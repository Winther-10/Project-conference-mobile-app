const fs = require('fs');
const path = require('path');

const screensDir = path.join(__dirname, 'src', 'screens');

function replaceFontsInFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let originalContent = content;

  // Replace Outfit
  content = content.replace(/Outfit_700Bold/g, 'Lato_900Black');
  content = content.replace(/Outfit_600SemiBold/g, 'Lato_700Bold');
  content = content.replace(/Outfit_500Medium/g, 'Lato_700Bold');
  content = content.replace(/Outfit_400Regular/g, 'Lato_400Regular');

  // Replace Lexend
  content = content.replace(/Lexend_700Bold/g, 'Lato_700Bold');
  content = content.replace(/Lexend_600SemiBold/g, 'Lato_700Bold');
  content = content.replace(/Lexend_500Medium/g, 'Lato_400Regular');
  content = content.replace(/Lexend_400Regular/g, 'Lato_400Regular');
  content = content.replace(/Lexend_300Light/g, 'Lato_400Regular');

  // Replace OpenSans
  content = content.replace(/OpenSans_700Bold/g, 'Lato_700Bold');
  content = content.replace(/OpenSans_400Regular/g, 'Lato_400Regular');

  if (content !== originalContent) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Updated fonts in ${path.basename(filePath)}`);
  }
}

function processDirectory(directory) {
  const files = fs.readdirSync(directory);
  for (const file of files) {
    const fullPath = path.join(directory, file);
    if (fs.statSync(fullPath).isDirectory()) {
      processDirectory(fullPath);
    } else if (file.endsWith('.tsx') || file.endsWith('.ts')) {
      replaceFontsInFile(fullPath);
    }
  }
}

processDirectory(screensDir);
console.log('Font replacement complete.');
