const fs = require('fs');
const { GoogleGenerativeAI } = require("@google/generative-ai");

const genAI = new GoogleGenerativeAI(process.env.API_KEY);

const model_aqa = genAI.getGenerativeModel({ model: "aqa"});
const model_pro = genAI.getGenerativeModel({ model: "gemini-pro"});
const model_embed = genAI.getGenerativeModel({ model: "embedding-001"});
const model_img = genAI.getGenerativeModel({ model: "gemini-pro-vision" });

function fileToGenerativePart(path, mimeType) {
  return {
    inlineData: {
      data: Buffer.from(fs.readFileSync(path)).toString("base64"),
      mimeType
    },
  };
}

module.exports = {
  genAI,
  model_aqa,
  model_pro,
  model_embed,
  model_img,
  fileToGenerativePart
};
  