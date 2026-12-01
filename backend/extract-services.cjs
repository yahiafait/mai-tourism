const fs=require('node:fs')
const path=require('node:path')
const ts=require('typescript')

const controllers=[
 'auth/auth.controller.ts',
 'content/public-content.controller.ts',
 'catalog/public-catalog.controller.ts',
 'requests/public-requests.controller.ts',
 'account/account.controller.ts',
 'requests/admin-requests.controller.ts',
 'users/users.controller.ts',
 'content/admin-content.controller.ts',
 'audit/audit.controller.ts',
 'catalog/admin-catalog.controller.ts',
 'dashboard/dashboard.controller.ts'
]

for(const relative of controllers){
 const file=path.join(__dirname,'src','modules',relative)
 const source=fs.readFileSync(file,'utf8')
 const parsed=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true)
 const declaration=parsed.statements.find(ts.isClassDeclaration)
 if(!declaration?.name)throw Error('Classe introuvable : '+file)
 const controller=declaration.name.text
 const service=controller.replace(/Controller$/,'Service')
 const serviceFile=file.replace(/\.controller\.ts$/,'.service.ts')
 const imports=source.slice(0,declaration.getStart(parsed))
 const classHeader=source.slice(declaration.getStart(parsed),declaration.members.pos).replace(' extends AdminWrite','')
 const serviceMethods=[]
 const controllerMethods=[]
 for(const member of declaration.members){
  if(!ts.isMethodDeclaration(member)||!member.body||!member.name)throw Error('Membre non pris en charge : '+file)
  const header=source.slice(member.getStart(parsed),member.body.getStart(parsed))
  const body=source.slice(member.body.getStart(parsed),member.body.end)
  const noDecorators=header.replace(/^(?:\s*@[^^\r\n]*\r?\n)+/,'')
  serviceMethods.push('  '+noDecorators.trimStart()+body+'\n')
  const isPrivate=member.modifiers?.some(modifier=>modifier.kind===ts.SyntaxKind.PrivateKeyword)
  if(isPrivate)continue
  const args=member.parameters.map(parameter=>parameter.name.getText(parsed)).join(',')
  controllerMethods.push('  '+header.trimStart()+'{return this.service.'+member.name.getText(parsed)+'('+args+')}\n')
 }
 const serviceExtends=source.slice(declaration.getStart(parsed),declaration.members.pos).includes(' extends AdminWrite')?' extends AdminWrite':''
 const serviceSource=imports+"import {Injectable} from '@nestjs/common'\n\n@Injectable()\nexport class "+service+serviceExtends+' {\n'+serviceMethods.join('')+'}\n'
 let moduleTail=source.slice(declaration.end)
 moduleTail=moduleTail.replace(`providers:[SessionGuard]`,`providers:[SessionGuard,${service}]`)
 if(!moduleTail.includes(`providers:[SessionGuard,${service}]`))moduleTail=moduleTail.replace(`controllers:[${controller}]`,`controllers:[${controller}],providers:[${service}]`)
 const controllerSource=imports+`import {${service}} from './${path.basename(serviceFile,'.ts')}'\n\n`+classHeader+'\n  constructor(private readonly service:'+service+') {}\n'+controllerMethods.join('')+'}\n'+moduleTail
 fs.writeFileSync(serviceFile,serviceSource,'utf8')
 fs.writeFileSync(file,controllerSource,'utf8')
}
