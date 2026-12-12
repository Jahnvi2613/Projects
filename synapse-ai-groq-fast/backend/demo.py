
COURSES = {
    "Machine Learning Essentials": [
        (
            "Supervised learning",
            "Supervised learning uses labeled examples. "
            "Classification predicts categories.",
            "Which learning uses labeled examples?",
            "Supervised learning",
            [
                "Clustering",
                "Reinforcement learning",
                "Unsupervised learning"
            ]
        ),
        (
            "Gradient descent",
            "Gradient descent reduces loss by updating "
            "parameters opposite to the gradient.",
            "What does gradient descent reduce?",
            "Loss",
            [
                "Dataset size",
                "Feature count",
                "Memory"
            ]
        )
    ],

    "Generative AI and RAG": [
        (
            "Retrieval",
            "Retrieval augmented generation retrieves "
            "relevant evidence before generating an answer.",
            "What precedes generation in RAG?",
            "Retrieval",
            [
                "Deletion",
                "Compression",
                "Random sampling"
            ]
        ),
        (
            "Embeddings",
            "Embeddings represent content as numerical "
            "vectors. Cosine similarity compares vector directions.",
            "What compares vector directions?",
            "Cosine similarity",
            [
                "File size",
                "Token count",
                "Learning rate"
            ]
        )
    ],

    "Python Programming": [
        (
            "Lists",
            "Python lists are mutable collections. "
            "Append adds an item to the end.",
            "Which method adds an item to the end?",
            "append",
            [
                "pop",
                "sort",
                "clear"
            ]
        ),
        (
            "Functions",
            "Functions encapsulate reusable behavior. "
            "Return sends a result to the caller.",
            "Which statement sends a result to the caller?",
            "return",
            [
                "break",
                "continue",
                "import"
            ]
        )
    ]
}


def course_data(title):

    rows = COURSES[title]

    chunks = []
    cards = []
    chapters = []

    for i, (topic, text, q, a, wrong) in enumerate(rows):

        start = i * 20

        chunks.append({
            "text": text,
            "start": start,
            "end": start + 20,
            "type": "transcript"
        })

        chapters.append({
            "title": topic,
            "start": start,
            "text": text
        })

        options = wrong.copy()
        options.insert(i, a)

        cards.append({
            "id": i,
            "question": q,
            "answer": a,
            "options": options,
            "start": start,
            "topic": topic,
            "explanation": text
        })

    return chunks, {
        "chapters": chapters,
        "notes": chapters,
        "cards": cards,

        "nodes": [
            {
                "name": row[0],
                "count": 1,
                "start": i * 20
            }
            for i, row in enumerate(rows)
        ],

        "edges": [
            [
                rows[0][0],
                rows[1][0]
            ]
        ]
    }
