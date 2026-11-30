import{r as p,j as e,d as c}from"./index-B8qXx_MR.js";function y({className:u,children:l,count:s=20,angle:i=215,color:o="#64748b",tailColor:f="#64748b",colorShift:t=!0,shiftHue:n=200}){const[g,m]=p.useState([]);return p.useEffect(()=>{const d=typeof window<"u"&&window.innerWidth<768?Math.min(s,12):s;m(Array.from({length:d},(x,r)=>({id:r,left:r*(100/d),delay:r*.37%5,duration:3+r*1.618%7})))},[s]),e.jsxs("div",{className:c("absolute inset-0 overflow-hidden",u),children:[e.jsx("style",{children:`
        @keyframes meteor-fall {
          0% {
            transform: rotate(${i}deg) translateX(0);
            opacity: 0;
            ${t?"filter: hue-rotate(0deg);":""}
          }
          8% {
            opacity: 1;
            ${t?"filter: hue-rotate(0deg);":""}
          }
          /* ── Colour crossover at the screen midpoint (40-60% of travel) ── */
          42% {
            ${t?"filter: hue-rotate(0deg);":""}
          }
          58% {
            ${t?`filter: hue-rotate(${n}deg);`:""}
          }
          92% {
            opacity: 1;
            ${t?`filter: hue-rotate(${n}deg);`:""}
          }
          100% {
            transform: rotate(${i}deg) translateX(-100vmax);
            opacity: 0;
            ${t?`filter: hue-rotate(${n}deg);`:""}
          }
        }
      `}),e.jsx("div",{className:"pointer-events-none absolute inset-0",style:{background:`
            radial-gradient(ellipse at 50% 0%, rgba(30, 40, 60, 0.3) 0%, transparent 50%),
            radial-gradient(ellipse at 100% 100%, rgba(20, 20, 40, 0.2) 0%, transparent 50%)
          `}}),g.map(a=>e.jsx("span",{className:"absolute h-0.5 w-0.5 rounded-full pointer-events-none",style:{top:"-40px",left:`${a.left}%`,backgroundColor:o,boxShadow:`0 0 3px 1px ${o}`,animation:`meteor-fall ${a.duration}s linear infinite`,animationDelay:`${a.delay}s`},children:e.jsx("span",{className:"absolute top-1/2 -translate-y-1/2",style:{left:"100%",width:"80px",height:"1px",background:`linear-gradient(to right, ${f}, transparent)`}})},a.id)),e.jsx("div",{className:"pointer-events-none absolute inset-0",style:{background:"radial-gradient(ellipse at center, transparent 0%, transparent 50%, rgba(10,10,15,0.8) 100%)"}}),l&&e.jsx("div",{className:"relative z-10 h-full w-full",children:l})]})}export{y as M};
