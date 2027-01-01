import { writeFileSync } from 'node:fs';
// Original culinary combinations, not diet prescriptions or full recipes.
// No fixed portions. Cooking steps, yields, ingredient lists including oil and salt
// and allergy metadata require confirmation before production.
const combos=[
 ['Frango grelhado, arroz e feijão, brócolis',[410,3,561,100]],
 ['Patinho grelhado, arroz e cenoura',[377,3,109]],
 ['Merluza assada, batata e couve-flor',[301,91,118]],
 ['Ovos cozidos, mandioca e salada de folhas',[488,129,78,157]],
 ['Lombo assado, batata-doce e abobrinha',[432,88,70]],
 ['Acém moído, arroz e abóbora',[326,3,64]],
 ['Salmão grelhado, batata e brócolis',[317,91,100]],
 ['Frango cozido, mandioca e chuchu',[408,129,112]],
 ['Feijão preto, arroz e couve',[567,3,116]],
 ['Lentilha, arroz e cenoura',[577,3,109]],
 ['Pintado grelhado, batata e abobrinha',[313,91,70]],
 ['Coxão mole cozido, arroz e beterraba',[351,3,97]],
 ['Sobrecoxa assada, batata e repolho',[413,91,151]],
 ['Ovos cozidos, arroz e brócolis',[488,3,100]],
 ['Frango grelhado, batata-doce e salada',[410,88,78,157]],
 ['Patinho grelhado, mandioca e couve-flor',[377,129,118]],
 ['Sardinha assada, arroz e abóbora',[318,3,64]],
 ['Lentilha, mandioca e repolho',[577,129,151]],
 ['Filé mignon grelhado, batata e cenoura',[358,91,109]],
 ['Merluza assada, arroz e chuchu',[301,3,112]],
 ['Acém cozido, batata-doce e couve',[328,88,116]],
 ['Feijão carioca, arroz e abobrinha',[561,3,70]],
 ['Frango grelhado, arroz integral e cenoura',[410,1,109]],
 ['Salmão grelhado, mandioca e salada',[317,129,78,157]],
 ['Sobrecoxa assada, arroz e brócolis',[413,3,100]],
 ['Ovos cozidos, batata e beterraba',[488,91,97]],
 ['Lombo assado, mandioca e chuchu',[432,129,112]],
 ['Coxão mole, batata e couve-flor',[351,91,118]],
 ['Sardinha assada, batata-doce e salada',[318,88,78,157]],
 ['Feijão preto, batata e cenoura',[567,91,109]]
];
const ideas=combos.map(([title,ids],i)=>({id:'idea-'+String(i+1).padStart(2,'0'),title,slots:['lunch','dinner'],components:ids.map((n,j)=>({foodId:'taco:'+n,role:j===0?'main':j===1?'base':n===561||n===567?'legume':'vegetable'})),status:'culinary_draft',portionMode:'manual',recipeComplete:false}));
writeFileSync(new URL('../data/meal-ideas.json',import.meta.url),JSON.stringify(ideas,null,2)+'\n');
