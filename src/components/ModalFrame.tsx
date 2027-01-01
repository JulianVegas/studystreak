import {useEffect,useId,useRef,type ReactNode} from "react";

export default function ModalFrame({title,onClose,children}:{title:string;onClose:()=>void;children:ReactNode}) {
  const panel=useRef<HTMLDivElement>(null);
  const close=useRef(onClose);
  const titleId=useId();
  useEffect(()=>{close.current=onClose;},[onClose]);
  useEffect(()=>{
    const previous=document.activeElement instanceof HTMLElement?document.activeElement:null;
    const originalOverflow=document.body.style.overflow;
    document.body.style.overflow="hidden";
    const focusable=()=>Array.from(panel.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex="0"]')??[]).filter(el=>el.getClientRects().length>0);
    panel.current?.focus();
    const keydown=(e:KeyboardEvent)=>{
      if(e.key==="Escape"){e.preventDefault();close.current();return;}
      if(e.key!=="Tab")return;
      const items=focusable(),first=items[0],last=items.at(-1);
      if(!first||!last){e.preventDefault();panel.current?.focus();return;}
      const active=document.activeElement;
      if(e.shiftKey&&(active===first||!items.includes(active as HTMLElement))){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&(active===last||!items.includes(active as HTMLElement))){e.preventDefault();first.focus();}
    };
    document.addEventListener("keydown",keydown);
    return ()=>{document.removeEventListener("keydown",keydown);document.body.style.overflow=originalOverflow;if(previous?.isConnected)previous.focus({preventScroll:true});};
  },[]);
  return <div className="modal-overlay"><div ref={panel} className="modal" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}><h3 id={titleId}>{title}</h3>{children}</div></div>;
}
