// Statutes and rules applied by the calculator. Shared by the app UI and the static SEO pages.
// Statute names and citations stay in English (official titles); explanations are localised.

export interface Law {
  id: string;
  name: string;      // official title
  citation: string;  // provision applied
  en: string;
  hi: string;
  hinglish: string;
}

export const LAWS: Law[] = [
  {
    id: 'wages',
    name: 'Code on Wages, 2019',
    citation: 'Section 2(y), definition of "wages"',
    en: 'Basic pay, dearness allowance and retaining allowance must together be at least 50% of total remuneration. If excluded allowances exceed 50%, the excess is treated as wages. The calculator therefore defaults basic pay to 50% of CTC. The four Labour Codes came into force on 21 November 2025.',
    hi: 'बेसिक वेतन, महंगाई भत्ता और रिटेनिंग भत्ता मिलकर कुल पारिश्रमिक का कम से कम 50% होने चाहिए। बाहर रखे गए भत्ते 50% से अधिक हों तो अतिरिक्त राशि वेतन मानी जाती है। इसलिए कैलकुलेटर में बेसिक का डिफ़ॉल्ट CTC का 50% है। चारों श्रम संहिताएँ 21 नवंबर 2025 से लागू हैं।',
    hinglish: 'Basic pay, DA aur retaining allowance milkar total remuneration ka kam se kam 50% hone chahiye. Baaki allowances 50% se zyada ho to extra amount wages mana jaata hai. Isliye calculator me basic ka default CTC ka 50% hai. Chaaron Labour Codes 21 November 2025 se laagu hain.',
  },
  {
    id: 'pf',
    name: 'Code on Social Security, 2020',
    citation: 'Chapter III (Employees\' Provident Fund) read with the EPF Scheme, 1952',
    en: 'Employer and employee each contribute 12% of wages to the Provident Fund. Mandatory contribution applies on wages up to ₹15,000 a month; many employers contribute on full basic. Both options are available in the calculator.',
    hi: 'नियोक्ता और कर्मचारी दोनों वेतन का 12% भविष्य निधि में जमा करते हैं। अनिवार्य योगदान ₹15,000 मासिक वेतन सीमा तक लागू है; कई कंपनियाँ पूरे बेसिक पर योगदान करती हैं। कैलकुलेटर में दोनों विकल्प उपलब्ध हैं।',
    hinglish: 'Employer aur employee dono wages ka 12% PF me dete hain. Mandatory contribution ₹15,000 monthly wage ceiling tak hai; kai companies poore basic par PF kaatti hain. Calculator me dono options hain.',
  },
  {
    id: 'gratuity',
    name: 'Code on Social Security, 2020',
    citation: 'Chapter V (Gratuity)',
    en: 'Gratuity accrues at 15 days\' wages for every completed year of service (15/26 of monthly wages), which is 4.81% of annual basic. It is payable after five years of continuous service, or after one year for fixed-term employees.',
    hi: 'ग्रेच्युटी हर पूरे वर्ष की सेवा पर 15 दिन के वेतन (मासिक वेतन का 15/26) की दर से बनती है, जो सालाना बेसिक का 4.81% है। यह पाँच वर्ष की लगातार सेवा के बाद, और फिक्स्ड-टर्म कर्मचारियों को एक वर्ष के बाद देय है।',
    hinglish: 'Gratuity har poore saal ki service par 15 din ki wages (monthly wages ka 15/26) ke hisaab se banti hai, yaani annual basic ka 4.81%. Ye 5 saal ki continuous service ke baad milti hai, aur fixed-term employees ko 1 saal ke baad.',
  },
  {
    id: 'itact',
    name: 'Income-tax Act, 2025',
    citation: 'In force from 1 April 2026; replaces the Income-tax Act, 1961',
    en: 'Tax Year 2026-27 slabs. New regime: nil up to ₹4 lakh, then 5% to 30%, standard deduction ₹75,000, and a rebate that makes tax nil up to ₹12 lakh of taxable income (formerly section 87A). Old regime: standard deduction ₹50,000 and rebate up to ₹5 lakh. Surcharge above ₹50 lakh and 4% health and education cess apply.',
    hi: 'कर वर्ष 2026-27 के स्लैब। नई व्यवस्था: ₹4 लाख तक शून्य, फिर 5% से 30%, ₹75,000 स्टैंडर्ड डिडक्शन, और ₹12 लाख कर योग्य आय तक कर शून्य करने वाली छूट (पूर्व धारा 87A)। पुरानी व्यवस्था: ₹50,000 स्टैंडर्ड डिडक्शन और ₹5 लाख तक छूट। ₹50 लाख से ऊपर सरचार्ज और 4% स्वास्थ्य एवं शिक्षा उपकर लागू।',
    hinglish: 'Tax Year 2026-27 ke slabs. New regime: ₹4 lakh tak nil, phir 5% se 30%, ₹75,000 standard deduction, aur ₹12 lakh taxable income tak tax zero karne wala rebate (pehle section 87A). Old regime: ₹50,000 standard deduction aur ₹5 lakh tak rebate. ₹50 lakh se upar surcharge aur 4% health and education cess.',
  },
  {
    id: 'hra',
    name: 'Income-tax Rules, 2026',
    citation: 'HRA exemption rule',
    en: 'HRA exemption is the least of: actual HRA received, rent paid minus 10% of salary, or 50% of salary in Mumbai, Delhi, Kolkata, Chennai, Bengaluru, Hyderabad, Pune and Ahmedabad (40% elsewhere). Available only under the old regime.',
    hi: 'HRA छूट इनमें से न्यूनतम है: प्राप्त वास्तविक HRA, किराया घटा वेतन का 10%, या मुंबई, दिल्ली, कोलकाता, चेन्नई, बेंगलुरु, हैदराबाद, पुणे और अहमदाबाद में वेतन का 50% (अन्य शहरों में 40%)। यह केवल पुरानी व्यवस्था में उपलब्ध है।',
    hinglish: 'HRA exemption in teeno me se sabse kam hota hai: actual HRA, rent minus salary ka 10%, ya Mumbai, Delhi, Kolkata, Chennai, Bengaluru, Hyderabad, Pune aur Ahmedabad me salary ka 50% (baaki cities me 40%). Sirf old regime me milta hai.',
  },
  {
    id: 'deductions',
    name: 'Income-tax Act, 2025',
    citation: 'Deductions corresponding to former sections 80C, 80D, 80CCD and 24(b)',
    en: 'Old regime deductions applied: investments including employee PF up to ₹1.5 lakh, health insurance premium, own NPS contribution up to ₹50,000, and home loan interest on a self-occupied house up to ₹2 lakh. Employer NPS is deductible up to 14% of basic in the new regime and 10% in the old regime.',
    hi: 'पुरानी व्यवस्था में लागू कटौतियाँ: कर्मचारी PF सहित ₹1.5 लाख तक निवेश, स्वास्थ्य बीमा प्रीमियम, ₹50,000 तक स्वयं का NPS योगदान, और स्व-अधिभोग वाले घर पर ₹2 लाख तक होम लोन ब्याज। नियोक्ता NPS नई व्यवस्था में बेसिक के 14% और पुरानी में 10% तक कटौती योग्य है।',
    hinglish: 'Old regime deductions: employee PF milakar ₹1.5 lakh tak investment, health insurance premium, ₹50,000 tak khud ka NPS, aur khud ke ghar par ₹2 lakh tak home loan interest. Employer NPS new regime me basic ke 14% aur old regime me 10% tak deductible hai.',
  },
  {
    id: 'pt',
    name: 'Constitution of India, Article 276; State profession tax laws',
    citation: 'Professional tax capped at ₹2,500 per year',
    en: 'Professional tax is levied by state governments and cannot exceed ₹2,500 a year. Rates differ by state; for example, Maharashtra levies it under the Maharashtra State Tax on Professions, Trades, Callings and Employments Act, 1975. Delhi does not levy it.',
    hi: 'प्रोफेशनल टैक्स राज्य सरकारें लगाती हैं और यह ₹2,500 प्रति वर्ष से अधिक नहीं हो सकता। दरें राज्य के अनुसार अलग हैं; उदाहरण के लिए महाराष्ट्र इसे महाराष्ट्र राज्य व्यवसाय कर अधिनियम, 1975 के तहत लगाता है। दिल्ली में यह लागू नहीं है।',
    hinglish: 'Professional tax state government lagati hai aur ye ₹2,500 saal se zyada nahi ho sakta. Rates state ke hisaab se alag hain; jaise Maharashtra ise Maharashtra State Tax on Professions Act, 1975 ke under lagata hai. Delhi me ye nahi lagta.',
  },
];
