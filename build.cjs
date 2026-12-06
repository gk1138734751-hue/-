const fs=require('node:fs'),path=require('node:path');
fs.cpSync('site','dist',{recursive:true});
for(const {rel,chunks} of require('./media-parts.json')){
 const output=path.join('dist',rel);
 fs.mkdirSync(path.dirname(output),{recursive:true});
 const fd=fs.openSync(output,'w');
 try{for(const chunk of chunks)fs.writeFileSync(fd,fs.readFileSync(path.join('media-parts',chunk)));}finally{fs.closeSync(fd);}
}

