import type { Lang } from '@/server/types';

/** The one-screen consent notice in Czech, Slovak and English. */
export const NOTICE: Record<Lang, {
  title: string;
  intro: string;
  items: [string, string, string][];
  free: string;
  yes: string;
  no: string;
  parentNote: string;
  explainer: string;
}> = {
  en: {
    title: 'What AttendAI stores about you',
    intro: 'Your school (SOŠ Lipová) wants to take attendance from one classroom photo. You decide whether your face is used.',
    items: [
      ['128', '128 numbers, not your photo', 'Your selfie becomes a list of 128 numbers, encrypted with the school key. The selfie is deleted right away.'],
      ['3.B', 'Only your own class', 'You are compared only with your class roster, never across the school or in corridors.'],
      ['min', 'Class photos gone in minutes', 'Deleted right after matching. Anything left is removed after 1 hour.'],
      ['EU', 'Stored in the EU', 'AWS Frankfurt. Never used to train models. Never used for exams, discipline or emotions.'],
      ['✓', 'Your teacher has the final word', 'Teachers see present or absent and fix any mistake before saving.'],
    ],
    free: 'Saying no costs you nothing: your teacher ticks you present by hand. You can withdraw any time; your data is then deleted within 24 hours.',
    yes: 'Yes, use my face',
    no: 'No, thanks',
    parentNote: 'Because the student is under 18, a parent decides too, with their own link.',
    explainer: 'In one minute: the teacher takes one photo at the start of the lesson. The server finds faces, compares them only with the class list, deletes the photo and shows the teacher a list to check. Only the 128 numbers made from your selfie are kept, and only while you agree.',
  },
  cs: {
    title: 'Co o vás AttendAI ukládá',
    intro: 'Vaše škola (SOŠ Lipová) chce zapisovat docházku z jedné fotky třídy. Vy rozhodujete, zda se použije váš obličej.',
    items: [
      ['128', '128 čísel, ne vaše fotka', 'Ze selfie vznikne 128 čísel zašifrovaných klíčem školy. Selfie se hned smaže.'],
      ['3.B', 'Jen vaše třída', 'Porovnáváte se jen se seznamem své třídy, nikdy v celé škole ani na chodbách.'],
      ['min', 'Fotky třídy zmizí za pár minut', 'Smažou se hned po porovnání. Co zbude, zmizí do 1 hodiny.'],
      ['EU', 'Uloženo v EU', 'AWS Frankfurt. Nikdy se nepoužije k trénování modelů, zkouškám, kázni ani emocím.'],
      ['✓', 'Poslední slovo má učitel', 'Učitel vidí přítomen/nepřítomen a každou chybu opraví před uložením.'],
    ],
    free: 'Odmítnutí vás nic nestojí: učitel vás zaškrtne ručně. Souhlas můžete kdykoli odvolat; data se pak smažou do 24 hodin.',
    yes: 'Ano, použijte můj obličej',
    no: 'Ne, děkuji',
    parentNote: 'Protože je studentovi méně než 18 let, rozhoduje také rodič vlastním odkazem.',
    explainer: 'Za minutu: učitel na začátku hodiny pořídí jednu fotku. Server najde obličeje, porovná je jen se seznamem třídy, fotku smaže a učiteli ukáže seznam ke kontrole. Uchovává se jen 128 čísel z vašeho selfie, a jen dokud souhlasíte.',
  },
  sk: {
    title: 'Čo o vás AttendAI ukladá',
    intro: 'Vaša škola (SOŠ Lipová) chce zapisovať dochádzku z jednej fotky triedy. Vy rozhodujete, či sa použije vaša tvár.',
    items: [
      ['128', '128 čísel, nie vaša fotka', 'Zo selfie vznikne 128 čísel zašifrovaných kľúčom školy. Selfie sa hneď zmaže.'],
      ['3.B', 'Len vaša trieda', 'Porovnávate sa len so zoznamom svojej triedy, nikdy v celej škole ani na chodbách.'],
      ['min', 'Fotky triedy zmiznú o pár minút', 'Zmažú sa hneď po porovnaní. Čo zostane, zmizne do 1 hodiny.'],
      ['EU', 'Uložené v EÚ', 'AWS Frankfurt. Nikdy sa nepoužije na trénovanie modelov, skúšky, disciplínu ani emócie.'],
      ['✓', 'Posledné slovo má učiteľ', 'Učiteľ vidí prítomný/neprítomný a každú chybu opraví pred uložením.'],
    ],
    free: 'Odmietnutie vás nič nestojí: učiteľ vás zaškrtne ručne. Súhlas môžete kedykoľvek odvolať; údaje sa potom zmažú do 24 hodín.',
    yes: 'Áno, použite moju tvár',
    no: 'Nie, ďakujem',
    parentNote: 'Keďže má študent menej ako 18 rokov, rozhoduje aj rodič vlastným odkazom.',
    explainer: 'Za minútu: učiteľ na začiatku hodiny urobí jednu fotku. Server nájde tváre, porovná ich len so zoznamom triedy, fotku zmaže a učiteľovi ukáže zoznam na kontrolu. Uchováva sa len 128 čísel z vášho selfie, a len kým súhlasíte.',
  },
};
