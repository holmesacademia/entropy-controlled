const fs = require('fs');
const pdfModule = require('pdf-parse');

const files = [
    'Entropy, Controlled Questionnaire.pdf',
    'Framing the question right.pdf',
    'LLM MASTER PROMPT.pdf',
    'PROMPT.pdf',
    'What design should be thinking-Digital Book.pdf'
];

async function extract() {
    // some versions of pdf-parse export an object, some export a function
    const pdf = typeof pdfModule === 'function' ? pdfModule : pdfModule.default;

    if (typeof pdf !== 'function') {
        console.log('Available exports:', Object.keys(pdfModule));
        return;
    }

    for (const file of files) {
        if (fs.existsSync(file)) {
            console.log(`Processing ${file}...`);
            const dataBuffer = fs.readFileSync(file);
            const data = await pdf(dataBuffer);
            fs.writeFileSync(file + '.txt', data.text);
            console.log(`Saved ${file}.txt`);
        } else {
            console.log(`${file} not found.`);
        }
    }
}

extract().catch(console.error);
