import {useMemo,useState} from 'react'
import {getCountries,getCountryCallingCode,parsePhoneNumberFromString,type CountryCode} from 'libphonenumber-js'

type Props={value?:string;onChange:(value:string)=>void;onBlur?:()=>void;name?:string;required?:boolean;invalid?:boolean;describedBy?:string;locale:'fr'|'en'}

const countries=getCountries()
type ParsedPhone={country?:CountryCode;nationalNumber:string;number:string}
const parse=(value:string,country?:CountryCode)=>parsePhoneNumberFromString(value,country) as unknown as ParsedPhone|undefined

function initialCountry(value:string):CountryCode{
 return parse(value)?.country||'MA'
}
function localPart(value:string,country:CountryCode){
 const parsed=parse(value,country)
 if(parsed)return parsed.nationalNumber
 const code=getCountryCallingCode(country)
 return value.startsWith('+'+code)?value.slice(code.length+1):value
}

export function InternationalPhoneInput({value='',onChange,onBlur,name,required=false,invalid=false,describedBy,locale}:Props){
 const [country,setCountry]=useState<CountryCode>(()=>initialCountry(value))
 const labels=useMemo(()=>new Intl.DisplayNames([locale],{type:'region'}),[locale])
 const options=useMemo(()=>countries.map(code=>({code,label:labels.of(code)||code,dial:getCountryCallingCode(code)})).sort((a,b)=>a.label.localeCompare(b.label,locale)),[labels,locale])
 const national=localPart(value,country)
 function format(raw:string,selected:CountryCode){
  if(!raw.trim()){onChange('');return}
  const parsed=parse(raw,selected)
  if(parsed){
   if(raw.trim().startsWith('+')&&parsed.country&&parsed.country!==selected)setCountry(parsed.country)
   onChange(parsed.number)
   return
  }
  const digits=raw.replace(/\D/g,'').replace(/^0+/,'')
  onChange(digits?'+'+getCountryCallingCode(selected)+digits:'')
 }
 return <div className="international-phone">
  <select aria-label={locale==='en'?'Country calling code':'Indicatif du pays'} value={country} onChange={event=>{const next=event.target.value as CountryCode;const current=localPart(value,country);setCountry(next);format(current,next)}}>
   {options.map(option=><option key={option.code} value={option.code}>{option.label} (+{option.dial})</option>)}
  </select>
  <input name={name} type="tel" inputMode="tel" autoComplete="tel-national" value={national} onChange={event=>format(event.target.value,country)} onBlur={onBlur} required={required} aria-invalid={invalid} aria-describedby={describedBy} placeholder={locale==='en'?'Phone number':'Numéro de téléphone'}/>
 </div>
}
