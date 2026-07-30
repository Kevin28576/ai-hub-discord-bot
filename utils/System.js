const fs = require('fs');
const path = require('path');

// 函式：刪除暫存資料夾
const deleteCacheDirectory = (directoryPath) => {
    if (fs.existsSync(directoryPath)) {
      const files = fs.readdirSync(directoryPath);
  
      files.forEach((file) => {
        const filePath = path.join(directoryPath, file);
        if (fs.lstatSync(filePath).isDirectory()) {
          deleteCacheDirectory(filePath); // 如果是目錄，遞迴刪除
        } else {
          fs.unlinkSync(filePath); // 如果是文件，直接刪除
        }
      });
  
      fs.rmdirSync(directoryPath); // 當目錄內容已經刪除後，刪除空目錄
    }
};

const wait = async (seconds) => {
  return new Promise(resolve => setTimeout(resolve, seconds * 1000));
};

module.exports = {
  deleteCacheDirectory,
  wait
};
  