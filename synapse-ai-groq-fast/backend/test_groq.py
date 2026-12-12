
import os
from dotenv import load_dotenv
from groq import Groq

load_dotenv(override=True)

api_key = os.getenv("GROQ_API_KEY")
model = os.getenv(
    "GROQ_MODEL",
    "llama-3.3-70b-versatile"
)

if not api_key:
    raise RuntimeError("GROQ_API_KEY is missing")

client = Groq(
    api_key=api_key,
    base_url="https://api.groq.com"
)

try:
    print("\nChecking Groq connection...")
    print("Base URL:", client.base_url)

    models = client.models.list()
    available_models = [m.id for m in models.data]

    print("\nAvailable models:")

    for model_id in available_models:
        print(model_id)

    print("\nConfigured model:", model)

    if model not in available_models:
        print("\nERROR: Configured model unavailable.")
        exit(1)

    print("\nTesting AI generation...")

    response = client.chat.completions.create(
        model=model,
        messages=[
            {
                "role": "user",
                "content": "Explain machine learning in one sentence."
            }
        ],
        temperature=0.3,
        max_completion_tokens=200
    )

    print("\nAI Response:")
    print(response.choices[0].message.content)

    print("\nSUCCESS: Groq API is working.")

except Exception as e:
    print("\nGROQ ERROR:")
    print(str(e))
