import { useState } from "react";
import axios from "axios";

import {
  analyzeNews,
  extractNewsFromUrl,
  extractNewsFromPdf,
} from "../../services/newsService";
import type { NewsSource } from "../../services/newsService";
import type { NewsAnalysisResult, NewsInputType } from "./types";

import PageHeader from "./components/Header";
import InputPanel from "./components/InputPanel";
import ResultPanel from "./components/ResultPanel";
import HistoryPanel from "./components/HistoryPanel";

const NewsDetection = () => {
  // Detection inputs

  const [activeInputType, setActiveInputType] =
    useState<NewsInputType>("text");

  const [text, setText] = useState("");
  const [url, setUrl] = useState("");

  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfFileName, setPdfFileName] = useState<string | null>(null);
  const [pdfParsing, setPdfParsing] = useState(false);

  // Detection results

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<NewsAnalysisResult | null>(null);

  // History panel

  const [showHistory, setShowHistory] = useState(false);
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);

  // -----------------------------------------
  // HELPERS
  // -----------------------------------------

  const changeInputType = (type: NewsInputType) => {
    setActiveInputType(type);
    setErrorMsg(null);
  };

  const handlePdfSelected = (file: File) => {
    setPdfFile(file);
    setPdfFileName(file.name);
    setText("");
    setErrorMsg(null);
  };

  const clearPdf = () => {
    setPdfFile(null);
    setPdfFileName(null);
  };

  // -----------------------------------------
  // ANALYZE (mirrors the module's handleDetect flow:
  // auto-scrape URL / auto-extract PDF if not already done)
  // -----------------------------------------

  const analyze = async () => {
    setErrorMsg(null);

    let textToDetect = text.trim();

    try {
      // Auto-scrape URL if on URL tab and not yet extracted

      if (activeInputType === "url" && !textToDetect) {
        if (!url.trim()) {
          setErrorMsg("Please enter a valid news article URL.");
          return;
        }

        setPdfParsing(true);

        try {
          textToDetect = await extractNewsFromUrl(url.trim());
          setText(textToDetect);
        } catch (err) {
          console.error("URL scraping error:", err);
          setErrorMsg(
            "An error occurred while fetching content from the URL. " +
            "Please verify the URL and try again."
          );
          return;
        } finally {
          setPdfParsing(false);
        }
      }

      // Auto-extract PDF if on PDF tab and not yet extracted

      if (activeInputType === "pdf" && !textToDetect) {
        if (!pdfFile) {
          setErrorMsg("Please upload a PDF file.");
          return;
        }

        setPdfParsing(true);

        try {
          textToDetect = await extractNewsFromPdf(pdfFile);
          setText(textToDetect);
        } catch (err) {
          console.error("PDF extraction error:", err);

          if (axios.isAxiosError(err)) {
            setErrorMsg(
              err.response?.data?.detail ||
              "Could not extract text from that PDF."
            );
          } else {
            setErrorMsg("Could not extract text from that PDF.");
          }

          return;
        } finally {
          setPdfParsing(false);
        }
      }

      if (!textToDetect) {
        setErrorMsg("Please enter valid news text.");
        return;
      }

      setLoading(true);
      setResult(null);

      // Tell the backend where the text came from, so History can
      // show the original URL / PDF name / pasted text.
      const source: NewsSource =
        activeInputType === "url" && url.trim()
          ? { sourceType: "url", sourceUrl: url.trim() }
          : activeInputType === "pdf" && pdfFileName
            ? { sourceType: "pdf", sourceName: pdfFileName }
            : { sourceType: "text" };

      const response = await analyzeNews(textToDetect, source);

      setResult(response);
      setHistoryRefreshKey((k) => k + 1);
    } catch (error) {
      console.error("News Analysis Error:", error);

      if (axios.isAxiosError(error)) {
        const detail = error.response?.data?.detail;
        setErrorMsg(detail || "Analysis failed. Please try again.");
      } else {
        setErrorMsg(
          "Unable to connect to the backend. Please make sure the " +
          "backend is running."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  // -----------------------------------------
  // UI
  // -----------------------------------------

  return (
    <div className="space-y-8">
      <PageHeader
        showHistory={showHistory}
        onToggleHistory={() => setShowHistory((v) => !v)}
      />

      <div className="grid gap-8 lg:grid-cols-2">
        <InputPanel
          activeInputType={activeInputType}
          setActiveInputType={changeInputType}
          text={text}
          setText={setText}
          url={url}
          setUrl={setUrl}
          pdfFileName={pdfFileName}
          onPdfSelected={handlePdfSelected}
          onClearPdf={clearPdf}
          pdfParsing={pdfParsing}
          loading={loading}
          errorMsg={errorMsg}
          onAnalyze={analyze}
        />

        <ResultPanel
          loading={loading}
          result={result}
        />
      </div>

      {showHistory && (
        <HistoryPanel
          onClose={() => setShowHistory(false)}
          refreshKey={historyRefreshKey}
        />
      )}
    </div>
  );
};

export default NewsDetection;