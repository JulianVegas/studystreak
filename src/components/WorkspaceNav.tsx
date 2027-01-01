export type MainView="today"|"week"|"subjects"|"review"|"planner"|"knowledge"|"history"|"settings";
const nav: {id:MainView;label:string;path:string}[]=[
  {id:"today",label:"Today",path:"M3 10.5 12 3l9 7.5V21h-6v-7H9v7H3z"},
  {id:"week",label:"This week",path:"M3 5h18v16H3zM3 9h18M7 3v4m10-4v4M7 13h3m4 0h3m-10 4h3"},
  {id:"subjects",label:"Subjects",path:"M4 4h6a2 2 0 0 1 2 2v15a4 4 0 0 0-4-3H4zM20 4h-6a2 2 0 0 0-2 2v15a4 4 0 0 1 4-3h4z"},
  {id:"review",label:"Review",path:"M4 11a8 8 0 1 1 2 6m-2-6V5m0 6h6m2-4v5l3 2"},
  {id:"planner",label:"Planner",path:"M5 4h14v17H5zM9 4V2m6 2V2M8 11l2 2 4-4m-6 8h8"},
  {id:"knowledge",label:"Knowledge",path:"M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"},
  {id:"history",label:"History",path:"M4 20V9m8 11V4m8 16v-7M3 21h18"},
  {id:"settings",label:"Settings",path:"M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2"},
];
export default function WorkspaceNav({view,onNavigate}:{view:MainView;onNavigate:(v:MainView)=>void}) {
  return <nav className="workspace-nav" aria-label="Study workspace">
    <span className="nav-caption">WORKSPACE</span>
    <div className="tab-bar">{nav.map(n=><button key={n.id} className={`tab-button ${view===n.id?"tab-button--active":""}`} type="button" aria-current={view===n.id?"page":undefined} onClick={()=>onNavigate(n.id)}>
      <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={n.path}/></svg><span>{n.label}</span>
    </button>)}</div>
    <div className="nav-foot"><span className="local-dot"/>Local-first workspace<br/><small>Your data stays on this device.</small></div>
  </nav>;
}
