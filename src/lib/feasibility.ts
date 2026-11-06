export const FEASIBILITY_GATES=[
 {id:'entity',label:'Entity & ownership route',prompt:'Which entity can carry out your activity, with your ownership structure? Record the official route and any restrictions.'},
 {id:'work',label:'Work & immigration permission',prompt:'If you or your team will work locally, what status or permission is needed? Company ownership alone may not permit work.'},
 {id:'licences',label:'Activity-specific licences',prompt:'Which national and local permits apply to the actual service or product? Check the responsible authority.'},
 {id:'premises',label:'Premises & permitted use',prompt:'Does the intended address permit the activity? Confirm planning, lease, fire, health or other relevant approvals.'},
 {id:'tax',label:'Tax, payroll & banking setup',prompt:'What registrations, reporting, banking and employer obligations apply? Obtain case-specific professional advice when needed.'},
] as const;
export type FeasibilityStatus='unknown'|'needs_advice'|'confirmed'|'not_applicable';
export interface FeasibilityRecord {status:FeasibilityStatus;note:string;sourceUrl:string;reviewedOn:string;scopeKey?:string}
export const EMPTY_FEASIBILITY:FeasibilityRecord={status:'unknown',note:'',sourceUrl:'',reviewedOn:''};
export function isPublicSourceUrl(value:string){if(!value)return false;try{const url=new URL(value);return ['https:','http:'].includes(url.protocol)&&!url.username&&!url.password;}catch{return false;}}
export function hasDatedSupport(item:FeasibilityRecord,today:string){
 if(!['confirmed','not_applicable'].includes(item.status)||item.note.trim().length<20||!/^\d{4}-\d{2}-\d{2}$/.test(item.reviewedOn))return false;
 const date=new Date(`${item.reviewedOn}T00:00:00Z`);if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==item.reviewedOn||item.reviewedOn>today)return false;
 return item.status==='not_applicable'||isPublicSourceUrl(item.sourceUrl);
}
export function hasCurrentSupport(item:FeasibilityRecord,today:string,scopeKey:string){return hasDatedSupport(item,today)&&item.scopeKey===scopeKey;}
export function feasibilitySummary(records:Record<string,FeasibilityRecord>|undefined,today:string,scopeKey?:string){
 let documented=0,advice=0;for(const gate of FEASIBILITY_GATES){const item=records?.[gate.id]||EMPTY_FEASIBILITY;if(scopeKey===undefined?hasDatedSupport(item,today):hasCurrentSupport(item,today,scopeKey))documented++;if(item.status==='needs_advice')advice++;}return{documented,total:FEASIBILITY_GATES.length,advice,remaining:FEASIBILITY_GATES.length-documented};
}

/** Editing evidence does not silently reuse an earlier explicit scope review. */
export function applyFeasibilityEdit(record:FeasibilityRecord,changes:Partial<FeasibilityRecord>,currentScope:string):FeasibilityRecord {
 return {...record,...changes,scopeKey:changes.reviewedOn!==undefined?currentScope:''};
}
