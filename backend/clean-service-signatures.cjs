const fs=require('node:fs')
const path=require('node:path')
const ts=require('typescript')

const root=path.join(__dirname,'src','modules')
for(const directory of fs.readdirSync(root)){
 const folder=path.join(root,directory)
 if(!fs.statSync(folder).isDirectory())continue
 for(const name of fs.readdirSync(folder).filter(value=>value.endsWith('.service.ts'))){
  const file=path.join(folder,name)
  let source=fs.readFileSync(file,'utf8')
  const parsed=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true)
  const declaration=parsed.statements.find(ts.isClassDeclaration)
  if(!declaration)throw Error('Classe absente : '+file)
  const replacements=[]
  for(const member of declaration.members){
   if(!ts.isMethodDeclaration(member)||!member.body||!member.name)throw Error('Méthode attendue : '+file)
   const modifiers=(member.modifiers||[]).filter(value=>!ts.isDecorator(value)).map(value=>value.getText(parsed)).join(' ')
   const params=member.parameters.map(parameter=>{
    const decorators=ts.getDecorators(parameter)||[]
    const start=decorators.length?decorators[decorators.length-1].end:parameter.getStart(parsed)
    return source.slice(start,parameter.end).trim()
   }).join(',')
   const type=member.type?':'+member.type.getText(parsed):''
   const header='  '+(modifiers?modifiers+' ':'')+member.name.getText(parsed)+'('+params+')'+type+' '
   replacements.push({start:member.getStart(parsed),end:member.body.getStart(parsed),text:header})
  }
  for(const replacement of replacements.reverse())source=source.slice(0,replacement.start)+replacement.text+source.slice(replacement.end)
  fs.writeFileSync(file,source,'utf8')
 }
}
