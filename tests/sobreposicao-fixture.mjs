// Invented captions only: partial overlap, duplicate and adversarial near-match.
export function casos(){
 const n=8000,ant='a '.repeat(n-1)+'b',novas='a '.repeat(n).trim();
 const make=(a,b)=>[{ini:0,fim:10,texto:a,tempoConfirmado:true},{ini:5,fim:15,texto:b,tempoConfirmado:true}];
 const repetido='Técnica fictícia café motor. '.repeat(400).trim();
 return {
   adversarial:make(ant,novas),
   parcial:make('Introdução fictícia '+repetido,repetido+' Continuação distinta.'),
   duplicado:[...make(repetido,repetido),{ini:16,fim:20,texto:'Última fala fictícia.',tempoConfirmado:true}]
 };
}
