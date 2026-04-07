import os
from pypdf import PdfReader

files = [
    'Entropy, Controlled Questionnaire.pdf',
    'Framing the question right.pdf',
    'LLM MASTER PROMPT.pdf',
    'PROMPT.pdf',
    'What design should be thinking-Digital Book.pdf'
]

for file in files:
    if os.path.exists(file):
        try:
            reader = PdfReader(file)
            text = ""
            for page in reader.pages:
                text += page.extract_text() + "\n"
            with open(file + '.txt', 'w', encoding='utf-8') as f:
                f.write(text)
            print(f"Extracted {file}")
        except Exception as e:
            print(f"Failed {file}: {e}")
    else:
        print(f"Missing {file}")
