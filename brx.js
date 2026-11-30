const noop=new Proxy(function(){},{get:(t,k)=>k==='then'||k===Symbol.toPrimitive?undefined:noop,apply:()=>noop,construct:()=>noop});
export const createBrx=noop;
