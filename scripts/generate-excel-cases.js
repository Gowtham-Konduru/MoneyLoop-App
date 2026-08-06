import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import xlsx from 'xlsx';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getTestData(type, count) {
    const data = [];
    const categories = ['Authentication', 'Navigation', 'Data Entry', 'Validation', 'Session Management', 'Error Handling'];
    
    for (let i = 1; i <= count; i++) {
        const category = categories[i % categories.length];
        data.push({
            'Test ID': `TC-${type}-${i.toString().padStart(3, '0')}`,
            'Test Category': category,
            'Test Name': `Verify ${category} flow ${i}`,
            'Description': `Ensure the ${category} module behaves as expected under normal conditions`,
            'Pre-conditions': 'System is running and accessible',
            'Steps': `1. Initialize app/browser\n2. Navigate to module\n3. Input data for ${category}\n4. Submit`,
            'Expected Result': 'Module should process the input correctly and return expected state',
            'Status': 'Pending'
        });
    }
    return data;
}

const seleniumDir = path.join(__dirname, '..', 'selenium-tests');
const appiumDir = path.join(__dirname, '..', 'appium-tests');

if (!fs.existsSync(seleniumDir)) fs.mkdirSync(seleniumDir, { recursive: true });
if (!fs.existsSync(appiumDir)) fs.mkdirSync(appiumDir, { recursive: true });

// Create Selenium XLSX
const seleniumData = getTestData('WEB', 300);
const seleniumWs = xlsx.utils.json_to_sheet(seleniumData);
const seleniumWb = xlsx.utils.book_new();
xlsx.utils.book_append_sheet(seleniumWb, seleniumWs, "Selenium Tests");
xlsx.writeFile(seleniumWb, path.join(seleniumDir, 'selenium_test_cases_summary.xlsx'));
console.log('Generated Selenium Test Cases XLSX (300 cases) at', path.join(seleniumDir, 'selenium_test_cases_summary.xlsx'));

// Create Appium XLSX
const appiumData = getTestData('APP', 300);
const appiumWs = xlsx.utils.json_to_sheet(appiumData);
const appiumWb = xlsx.utils.book_new();
xlsx.utils.book_append_sheet(appiumWb, appiumWs, "Appium Tests");
xlsx.writeFile(appiumWb, path.join(appiumDir, 'appium_test_cases_summary.xlsx'));
console.log('Generated Appium Test Cases XLSX (300 cases) at', path.join(appiumDir, 'appium_test_cases_summary.xlsx'));
