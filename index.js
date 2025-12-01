const fs = require("fs");
const path = require("path");
const axios = require("axios");
const XLSX = require("xlsx");

const INPUT_FILE = "input.xlsx";
const DOWNLOAD_DIR = "downloads";

if (!fs.existsSync(DOWNLOAD_DIR)) {
  fs.mkdirSync(DOWNLOAD_DIR);
}

async function downloadImage(url, folderPath, index) {
  try {
    const response = await axios({
      method: "GET",
      url: url,
      responseType: "stream",
    });

    let ext = path.extname(url).split("?")[0];
    if (!ext) {
      const contentType = response.headers["content-type"];
      if (contentType) {
        ext = "." + contentType.split("/")[1];
      } else {
        ext = ".jpg";
      }
    }

    const filename = `image_${index + 1}${ext}`;
    const filePath = path.join(folderPath, filename);

    const writer = fs.createWriteStream(filePath);
    response.data.pipe(writer);

    return new Promise((resolve, reject) => {
      writer.on("finish", resolve);
      writer.on("error", reject);
    });
  } catch (error) {
    console.error(`Error downloading ${url}: ${error.message}`);
  }
}

async function main() {
  console.log("Starting Image Extractor...");

  if (!fs.existsSync(INPUT_FILE)) {
    console.error(
      `Error: ${INPUT_FILE} not found. Please place the Excel file in the project root.`
    );
    return;
  }

  const workbook = XLSX.readFile(INPUT_FILE);
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];

  const data = XLSX.utils.sheet_to_json(sheet, { header: 1 });

  if (data.length > 0 && data[0][0] === "FolderName") {
    data.shift();
  }

  for (const row of data) {
    if (!row || row.length === 0) continue;

    const folderName = row[0];
    if (!folderName) continue;

    const safeFolderName = folderName
      .toString()
      .replace(/[^a-z0-9]/gi, "_")
      .toLowerCase();
    const folderPath = path.join(DOWNLOAD_DIR, safeFolderName);

    if (!fs.existsSync(folderPath)) {
      fs.mkdirSync(folderPath, { recursive: true });
      console.log(`Created folder: ${safeFolderName}`);
    }

    for (let i = 1; i < row.length; i++) {
      const url = row[i];
      if (url && typeof url === "string" && url.startsWith("http")) {
        console.log(`Downloading image for ${safeFolderName}...`);
        await downloadImage(url, folderPath, i);
      }
    }
  }

  console.log("All downloads completed!");
}

main();
