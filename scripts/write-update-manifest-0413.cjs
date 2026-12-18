const fs=require('fs'),path=require('path'),crypto=require('crypto');
const [file,platform,arch]=process.argv.slice(2),version='0.4.13',name=path.basename(file);
if(name!==`FTChartOn-${version}-${platform}-${arch}.zip`)throw Error('Unexpected update archive name');
const manifest={version,platform,arch,url:`https://github.com/FT-15/ft-charton-updates/releases/download/v${version}/${name}`,sha256:crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),size:fs.statSync(file).size};
fs.writeFileSync(file.replace(/\.zip$/,'.json'),JSON.stringify(manifest,null,2)+'\n');console.log(JSON.stringify(manifest));

