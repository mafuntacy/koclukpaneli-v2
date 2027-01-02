const {TwaGenerator,TwaManifest,ConsoleLog}=require('@bubblewrap/core');
(async()=>{const m=new TwaManifest(JSON.parse(require('fs').readFileSync(process.argv[2])));
console.log('dogrulama:',m.validate());await new TwaGenerator().createTwaProject(process.argv[3],m,new ConsoleLog('uret'));console.log('tamam')})().catch(e=>{console.error(e);process.exit(1)});
