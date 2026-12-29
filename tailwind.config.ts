import type { Config } from "tailwindcss";
export default { content:["./app/**/*.{ts,tsx}","./components/**/*.{ts,tsx}"], theme:{extend:{colors:{emeraldbrand:"#078B58",deep:"#056B45",navy:"#102A43",ice:"#EAF6FA",mist:"#F5F7F8"},boxShadow:{soft:"0 18px 45px rgba(16,42,67,.12)"},fontFamily:{sans:["Inter","ui-sans-serif","system-ui","sans-serif"]}}}, plugins:[] } satisfies Config;
