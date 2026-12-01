def calculate_final_score(
    unifd_score,
    community_score
):

    score = (
        0.7 * unifd_score
        +
        0.3 * community_score
    )

    return round(score, 4)