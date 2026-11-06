import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, ArrowDownToLine, ArrowLeft, RefreshCw } from 'lucide-react';
import { buildWorkspaceRecovery, serializeWorkspaceRecovery } from '../lib/workspaceRecovery';
import { isAssetLoadError } from '../lib/assetLoadError';
import './ErrorBoundary.css';
interface Props { children:ReactNode; fallback?:ReactNode }
interface State { hasError:boolean; error:Error|null; errorInfo:ErrorInfo|null; notice:string; confirmReload:boolean }
const cleanState = ():State => ({hasError:false,error:null,errorInfo:null,notice:'',confirmReload:false});
class ErrorBoundary extends Component<Props,State> {
 constructor(props:Props){super(props);this.state=cleanState();}
 static getDerivedStateFromError(error:Error):State{return {...cleanState(),hasError:true,error};}
 componentDidCatch(error:Error,errorInfo:ErrorInfo){
  if(import.meta.env.DEV)console.error('Flow view failed:',error,errorInfo);
  this.setState({error,errorInfo});
 }
 handleReset=()=>this.setState(cleanState());
 goHome=()=>{window.location.hash='/';this.handleReset();};
 keepRecovery=()=>{
  try{
   let storage:Storage|undefined;try{storage=window.localStorage;}catch{ /* Rescue the in-memory drafts without storage access. */ }
   const copy=buildWorkspaceRecovery(storage,new Date().toISOString());
   const text=serializeWorkspaceRecovery(copy);
   const url=URL.createObjectURL(new Blob([text],{type:'application/json;charset=utf-8'}));
   const link=document.createElement('a');link.href=url;link.download='flow-private-recovery.json';link.click();
   setTimeout(()=>URL.revokeObjectURL(url),1000);
   this.setState({notice:`Recovery download requested. Check your browser’s downloads and keep the file private.${copy.issues.length?' Some records were unavailable; the file lists those gaps.':''} This is a rescue copy, not a normal restore backup.`});
  }catch{this.setState({notice:'The recovery download could not start. Leave this tab open and do not clear browser data. No saved records were deleted.'});}
 };
 render(){
  if(!this.state.hasError)return this.props.children;
  if(this.props.fallback)return this.props.fallback;
  const assetFailure=isAssetLoadError(this.state.error);
  return <main className="flow-error-shell"><section className="flow-error-card" aria-labelledby="flow-error-heading">
   <span className="flow-error-brand">f<span>flow</span></span><div className="flow-error-icon"><AlertTriangle size={25} aria-hidden="true"/></div>
   <p className="flow-error-kicker">LET’S KEEP YOUR WORK SAFE</p><h1 id="flow-error-heading">{assetFailure?'Some app files could not load.':'This view could not open.'}</h1>
   <p>{assetFailure?'This tab could be using files from an earlier Flow update, or the connection may have failed. A full reload may be needed.':'The page may have encountered a loading or application error.'} Flow has not intentionally cleared your saved workspace. Keep a recovery copy before reloading if you have work to retain.</p>
   <div className="flow-error-actions"><button className="primary" onClick={this.keepRecovery}><ArrowDownToLine size={16} aria-hidden="true"/>Download recovery copy</button>{assetFailure?<button onClick={()=>this.setState({confirmReload:true})}><RefreshCw size={16} aria-hidden="true"/>Review reload options</button>:<button onClick={this.handleReset}><RefreshCw size={16} aria-hidden="true"/>Try this view again</button>}<button onClick={this.goHome}><ArrowLeft size={16} aria-hidden="true"/>Return to the globe</button></div>
   <div className="flow-error-recovery"><h2>Do not clear browser data.</h2><p>That can remove locally saved work. The private rescue file includes available global decision, shortlist and checklist records, plus retained session drafts. It excludes SEA projects, account credentials and server data. Saved and unsaved copies may differ; the normal backup importer cannot restore this rescue format.</p></div>
   {this.state.notice&&<p className="flow-error-notice" role="status">{this.state.notice}</p>}
   {assetFailure?<p>There is no automatic reload. Review the reload options after keeping any recovery copy you need.</p>:<details><summary>If retrying does not help</summary><p>Check your connection. A newer site version may need a full reload, but reloading closes unsaved session drafts. There is no automatic reload.</p><button onClick={()=>this.setState({confirmReload:true})}>Review reload options</button></details>}
   {this.state.confirmReload&&<section className="flow-error-confirm" aria-label="Confirm full reload"><h2>Reload and close this session?</h2><p>Unsaved drafts can be lost. Check that any recovery file you need downloaded before continuing. Reloading does not deliberately erase browser-saved records, but their availability cannot be guaranteed.</p><div><button onClick={()=>window.location.reload()}>Reload this page</button><button onClick={()=>this.setState({confirmReload:false})}>Keep this page open</button></div></section>}
   {import.meta.env.DEV&&this.state.error&&<details><summary>Development diagnostics</summary><pre>{this.state.error.message}{'\n'}{this.state.errorInfo?.componentStack}</pre></details>}
   <small>Local recovery only. Nothing in this copy is sent to a server.</small>
  </section></main>;
 }
}
export default ErrorBoundary;
