import * as XLSX from 'xlsx';
import { Caisse, FloatRecord, day } from './domain';

type ImportResult={caisse:Omit<Caisse,'id'|'numero'|'total'|'soldeCash'|'soldeMomo'|'solde'|'syncStatus'|'updatedAt'>[];floats:Omit<FloatRecord,'id'|'numero'|'soldes'|'syncStatus'|'updatedAt'>[]};
const clean=(value:unknown)=>String(value??'').trim();
const norm=(value:unknown)=>clean(value).toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const amount=(value:unknown)=>{if(typeof value==='number')return Math.max(0,Math.round(value));const parsed=Number(clean(value).replace(/[^0-9-]/g,''));return Number.isFinite(parsed)?Math.max(0,Math.round(parsed)):0};
const dateValue=(value:unknown):string|undefined=>{if(typeof value==='number'&&value>=20000&&value<=80000){const parts=XLSX.SSF.parse_date_code(value);if(parts)return `${parts.y}-${String(parts.m).padStart(2,'0')}-${String(parts.d).padStart(2,'0')}`;}if(value instanceof Date&&!Number.isNaN(value.getTime()))return `${value.getFullYear()}-${String(value.getMonth()+1).padStart(2,'0')}-${String(value.getDate()).padStart(2,'0')}`;const text=clean(value);if(/^\d{4}-\d{2}-\d{2}$/.test(text))return text;const match=text.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{2,4})$/);if(match){const year=match[3].length===2?`20${match[3]}`:match[3];return `${year}-${match[2].padStart(2,'0')}-${match[1].padStart(2,'0')}`;}return undefined};
const rows=(sheet:XLSX.WorkSheet)=>XLSX.utils.sheet_to_json<unknown[]>(sheet,{header:1,raw:true,defval:''});
const sheetDate=(sheet:XLSX.WorkSheet,name:string)=>{for(const [address,cell] of Object.entries(sheet)){if(address[0]==='!')continue;const found=dateValue((cell as XLSX.CellObject).v);if(found)return found}const iso=name.match(/(20\d{2})[-_/](\d{1,2})[-_/](\d{1,2})/);return iso?`${iso[1]}-${iso[2].padStart(2,'0')}-${iso[3].padStart(2,'0')}`:undefined};

export async function readLedgerWorkbook(file:File):Promise<ImportResult>{
 const book=XLSX.read(await file.arrayBuffer(),{type:'array',cellDates:true});
 const sheets=book.SheetNames.map(name=>({name,sheet:book.Sheets[name]}));
 const caisseItem=sheets.find(item=>norm(item.name).includes('caisse'))||sheets.find(item=>rows(item.sheet).some(row=>norm(row[0])==='noms'&&norm(row[4]).includes('encaissements')));
 const floatItem=sheets.find(item=>norm(item.name).includes('float'))||sheets.find(item=>rows(item.sheet).some(row=>norm(row[0])==='noms'&&norm(row[2])==='appros'));
 const caisseSheet=caisseItem?.sheet,floatSheet=floatItem?.sheet;
 if(!caisseSheet&&!floatSheet)throw new Error('Ce fichier ne contient pas de feuille Caisse ou Encours float reconnue.');
 const caisseFallback=caisseSheet&&caisseItem?sheetDate(caisseSheet,caisseItem.name):undefined;
 const floatFallback=floatSheet&&floatItem?sheetDate(floatSheet,floatItem.name):undefined;
 const caisseTable=caisseSheet?rows(caisseSheet):[];const caisseHeader=caisseTable.findIndex(row=>row.some(cell=>norm(cell)==='noms')&&row.some(cell=>['cash','total cash','encaissements'].some(label=>norm(cell).includes(label))));const caisseTop=caisseTable[caisseHeader]||[];const caisseSub=caisseTable[caisseHeader+1]||[];const caisseCol=(...labels:string[])=>{for(let i=0;i<caisseTop.length;i++)if(labels.some(label=>norm(caisseTop[i])===label||norm(caisseTop[i]).includes(label)))return i;return -1};const caisseSubCol=(label:string)=>caisseSub.findIndex(cell=>norm(cell)===label);const caisseRows=caisseHeader>=0?caisseTable.slice(caisseHeader+2):[];
 let caisseCurrentDate=caisseFallback||day();
 const caisse=caisseRows.flatMap(row=>{const dateIndex=caisseCol('date');const foundDate=dateIndex>=0?dateValue(row[dateIndex]):row.map(dateValue).find(Boolean);if(foundDate)caisseCurrentDate=foundDate;const noms=clean(row[caisseCol('noms')>=0?caisseCol('noms'):0]);const cashIndex=caisseSubCol('cash')>=0?caisseSubCol('cash'):caisseCol('total cash')>=0?caisseCol('total cash'):4,momoIndex=caisseSubCol('momo')>=0?caisseSubCol('momo'):caisseCol('total momo')>=0?caisseCol('total momo'):5;const cash=amount(row[cashIndex]),momo=amount(row[momoIndex]);const dcIndex=caisseCol('decaissement cash');const dmIndex=caisseCol('decaissement mobile');const legacyIndex=caisseCol('ancien decaissement','decaissements');const dc=dcIndex>=0?amount(row[dcIndex]):0,dm=dmIndex>=0?amount(row[dmIndex]):0,legacy=legacyIndex>=0?amount(row[legacyIndex]):amount(row[7]);const localitesIndex=caisseCol('localites'),simIndex=caisseCol('identifiants'),phoneIndex=caisseCol('numeros agent'),obsIndex=caisseCol('observations');if(!noms&&cash===0&&momo===0&&dc===0&&dm===0&&legacy===0)return [];return [{date:caisseCurrentDate,noms:noms||'SANS NOM',localites:clean(row[localitesIndex>=0?localitesIndex:1]),sim:clean(row[simIndex>=0?simIndex:2]),numeroAgent:clean(row[phoneIndex>=0?phoneIndex:3]),cash,momo,decaissementCash:dc,decaissementMomo:dm,decaissements:legacy,observations:clean(row[obsIndex>=0?obsIndex:9])}];});
 const floats=(floatSheet?rows(floatSheet).slice(2):[]).flatMap(row=>{
   const noms=clean(row[0]),appro=amount(row[2]),versements=amount(row[3]);
   if(!noms&&appro===0&&versements===0)return [];
   return [{date:row.map(dateValue).find(Boolean)||floatFallback||day(),noms:noms||'SANS NOM',numeros:clean(row[1]),appro,versements}];
 });
 return {caisse,floats};
}

const formula=(f:string)=>({t:'n',f});
export function downloadLedgerWorkbook(caisse:Caisse[],floats:FloatRecord[]){
 const book=XLSX.utils.book_new();
 const floatRows:unknown[][]=[[new Date(),'', '', '', ''],['NOMS','NUMEROS','APPROS','VERSEMENTS','SOLDES'],...floats.map((row,index)=>{const line=index+3;return [row.noms,row.numeros,row.appro,row.versements,formula(`SUMIF($A$3:A${line},A${line},$C$3:C${line})-SUMIF($A$3:A${line},A${line},$D$3:D${line})`)]})];
 const floatSheet=XLSX.utils.aoa_to_sheet(floatRows);floatSheet['!merges']=[XLSX.utils.decode_range('A1:E1')];floatSheet['!cols']=[{wch:28},{wch:18},{wch:16},{wch:16},{wch:16}];floatSheet.A1.z='dd/mm/yyyy';
 const caisseRows:unknown[][]=[['DATE','N°','NOMS','LOCALITES','NOMS IDENTIFIANTS DE LA SIM AGENT','NUMEROS AGENT','TOTAL CASH','TOTAL MOMO','TOTAL','DÉCAISSEMENT CASH','DÉCAISSEMENT MOBILE MONEY','ANCIEN DÉCAISSEMENT NON VENTILÉ','SOLDE CASH','SOLDE MOBILE','SOLDE TOTAL','OBSERVATIONS'],...caisse.map((row,index)=>{const line=index+2,previous=line-1;return [row.date,row.numero,row.noms,row.localites,row.sim,row.numeroAgent,row.cash,row.momo,formula(`G${line}+H${line}`),row.decaissementCash||0,row.decaissementMomo||0,row.decaissements||0,formula(`G${line}-J${line}`),formula(`H${line}-K${line}`),formula(line===2?`I${line}-J${line}-K${line}-L${line}`:`O${previous}+I${line}-J${line}-K${line}-L${line}`),row.observations]})];
 const caisseSheet=XLSX.utils.aoa_to_sheet(caisseRows);caisseSheet['!cols']=[{wch:14},{wch:8},{wch:24},{wch:20},{wch:35},{wch:18},{wch:15},{wch:15},{wch:15},{wch:18},{wch:23},{wch:30},{wch:15},{wch:15},{wch:18},{wch:30}];
 XLSX.utils.book_append_sheet(book,floatSheet,'encours float');XLSX.utils.book_append_sheet(book,caisseSheet,'caisse');
 XLSX.writeFile(book,`Digi-Caisse-${day()}.xlsx`,{compression:true});
}
