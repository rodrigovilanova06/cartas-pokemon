// Escreve o SQL que põe no servidor a lista de palavras de public/filtro.js. Uso: node tools/filtro_sql.js
const fs=require('fs'),vm=require('vm'),c={};vm.createContext(c);
vm.runInContext(fs.readFileSync(__dirname+'/../public/filtro.js','utf8')+';var L=FL_L.join(" "),R=FL_R.source',c);
if(process.argv[2]==='re')process.stdout.write(c.R);
else process.stdout.write(`select social.filtro_poe('${c.L}');\n`);
