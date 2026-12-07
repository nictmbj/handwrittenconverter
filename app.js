const FONT_MAP = {
  jaga: {
    family: "'Jaga Font', 'Patrick Hand', 'Indie Flower', cursive",
    note: "Jaga Font: Compact, crisp ballpoint-pen note-taking print.",
    letterSpacing: "0.3px"
  },
  journal: {
    family: "'Journal', 'Caveat', cursive",
    note: "Best Overall: Very natural, slightly slanted casual penmanship."
  },
  gunny: {
    family: "'Gunny Handwriting', 'Patrick Hand', cursive",
    note: "Best Overall: Realistic everyday ballpoint-pen writing."
  },
  jenna: {
    family: "'Jenna Sue', 'Nothing You Could Do', cursive",
    note: "Best Overall: Thin, slightly uneven, authentic-looking handwriting."
  },
  handtest: {
    family: "'Hand Test', 'Reenie Beanie', cursive",
    note: "Best Overall: Casual, slightly rushed natural handwriting."
  },
  angelina: {
    family: "'Angelina', 'Homemade Apple', cursive",
    note: "Other Natural Option: Natural, flowing print/cursive mix."
  },
  daniel: {
    family: "'Daniel', 'Indie Flower', cursive",
    note: "Other Natural Option: Realistic, slightly messy print."
  },
  hannah: {
    family: "'Hannahs Messy Handwriting', 'Shadows Into Light', cursive",
    note: "Other Natural Option: Casual, everyday note-taking style."
  },
  talking: {
    family: "'Talking to the Moon', 'Kalam', cursive",
    note: "Other Natural Option: Neat, natural everyday handwriting."
  }
};

const fileInput = document.getElementById("fileInput");
const browseBtn = document.getElementById("browseBtn");
const dropZone = document.getElementById("dropZone");
const fileNameEl = document.getElementById("fileName");
const fontSelect = document.getElementById("fontSelect");
const fontHint = document.getElementById("fontHint");
const paperStyle = document.getElementById("paperStyle");
const pageSize = document.getElementById("pageSize");
const inkColor = document.getElementById("inkColor");
const fontSize = document.getElementById("fontSize");
const fontSizeVal = document.getElementById("fontSizeVal");
const lineHeight = document.getElementById("lineHeight");
const lineHeightVal = document.getElementById("lineHeightVal");
const textEditor = document.getElementById("textEditor");
const paperPage = document.getElementById("paperPage");
const handwrittenOutput = document.getElementById("handwrittenOutput");
const wordCountEl = document.getElementById("wordCount");
const downloadPngBtn = document.getElementById("downloadPngBtn");
const downloadPdfBtn = document.getElementById("downloadPdfBtn");

function updatePreview() {
  const selected = FONT_MAP[fontSelect.value];
  handwrittenOutput.style.fontFamily = selected.family;
  handwrittenOutput.style.letterSpacing = selected.letterSpacing || "normal";
  fontHint.textContent = selected.note;

  paperPage.className = `paper-page ${paperStyle.value} size-${pageSize.value}`;
  handwrittenOutput.style.color = inkColor.value;
  handwrittenOutput.style.fontSize = `${fontSize.value}px`;
  handwrittenOutput.style.lineHeight = lineHeight.value;

  fontSizeVal.textContent = fontSize.value;
  lineHeightVal.textContent = lineHeight.value;

  const text = textEditor.value;
  handwrittenOutput.textContent =
    text.trim().length > 0
      ? text
      : "Upload a Word (.docx) document or type in the editor to see your handwritten preview here.";

  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  wordCountEl.textContent = `${words} ${words === 1 ? "word" : "words"}`;
}

async function handleFile(file) {
  if (!file) return;
  fileNameEl.textContent = `Loaded: ${file.name}`;

  if (file.name.toLowerCase().endsWith(".docx")) {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ arrayBuffer });
      textEditor.value = result.value.trim();
      updatePreview();
    } catch (err) {
      alert("Could not read this .docx file. Please check that it is a valid Word document.");
      console.error(err);
    }
  } else if (file.name.toLowerCase().endsWith(".txt")) {
    textEditor.value = await file.text();
    updatePreview();
  } else {
    alert("Please upload a .docx or .txt file.");
  }
}

browseBtn.addEventListener("click", () => fileInput.click());
dropZone.addEventListener("click", (e) => {
  if (e.target !== browseBtn) fileInput.click();
});

fileInput.addEventListener("change", (e) => handleFile(e.target.files[0]));

dropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropZone.classList.add("dragover");
});

dropZone.addEventListener("dragleave", () => {
  dropZone.classList.remove("dragover");
});

dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropZone.classList.remove("dragover");
  handleFile(e.dataTransfer.files[0]);
});

[fontSelect, paperStyle, pageSize, inkColor, fontSize, lineHeight, textEditor].forEach((el) => {
  el.addEventListener("input", updatePreview);
  el.addEventListener("change", updatePreview);
});

downloadPngBtn.addEventListener("click", async () => {
  downloadPngBtn.disabled = true;
  downloadPngBtn.textContent = "Rendering PNG...";
  try {
    const canvas = await html2canvas(paperPage, { scale: 2, useCORS: true });
    const link = document.createElement("a");
    link.download = "handwritten-document.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  } finally {
    downloadPngBtn.disabled = false;
    downloadPngBtn.textContent = "Download PNG";
  }
});

downloadPdfBtn.addEventListener("click", async () => {
  downloadPdfBtn.disabled = true;
  downloadPdfBtn.textContent = "Generating PDF...";
  try {
    const canvas = await html2canvas(paperPage, { scale: 2, useCORS: true });
    const imgData = canvas.toDataURL("image/png");
    const { jsPDF } = window.jspdf;
    const size = pageSize.value;
    let pdf;

    if (size === "a4" || size === "letter") {
      pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: size });
      const pdfW = pdf.internal.pageSize.getWidth();
      const pdfH = pdf.internal.pageSize.getHeight();
      const imgH = (canvas.height * pdfW) / canvas.width;

      let heightLeft = imgH;
      let position = 0;

      pdf.addImage(imgData, "PNG", 0, position, pdfW, imgH);
      heightLeft -= pdfH;

      while (heightLeft > 0) {
        position = heightLeft - imgH;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, pdfW, imgH);
        heightLeft -= pdfH;
      }
    } else {
      pdf = new jsPDF({
        orientation: "portrait",
        unit: "px",
        format: [canvas.width / 2, canvas.height / 2]
      });
      pdf.addImage(imgData, "PNG", 0, 0, canvas.width / 2, canvas.height / 2);
    }
    pdf.save(`handwritten-document-${size}.pdf`);
  } finally {
    downloadPdfBtn.disabled = false;
    downloadPdfBtn.textContent = "Download PDF";
  }
});

updatePreview();
