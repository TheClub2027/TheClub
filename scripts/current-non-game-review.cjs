const fs=require('fs'),{spawnSync}=require('child_process');
const files=fs.readdirSync('src/lib').filter(n=>/\.test\.tsx?$/.test(n)&&n!=='game.test.ts').sort().map(n=>'src/lib/'+n);
console.log('Running',files.length,'test files');
const result=spawnSync(process.execPath,['--import','tsx','--test','--test-concurrency=1',...files],{stdio:'inherit',env:process.env});
process.exit(result.status??1);
