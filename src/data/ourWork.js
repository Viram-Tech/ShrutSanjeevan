// -----------------------------------------------------------------------------
// "Our work" — the granths currently under research (संशोधनाधीन ग्रंथो).
//
// The write-ups are the kendra's own Hindi text, kept as close to the handwritten
// original as possible (its spelling included), and are shown as-is in every
// site language. Only the page heading and labels around them are translated
// (see `ourWork` in translations.js).
//
//   title   The name of the work.
//   stats   Optional headline figures shown beside the text.
//   image   Optional picture from the work's own manuscripts: { src, alt, position }
//           (position: optional CSS object-position for the crop).
//   imageRight  Optional: put the picture card on the right, text on the left.
//   label       Optional corner for the number and title on the picture:
//               'bottom-left' (default), 'bottom-right', 'top-left' or 'top-right'.
//   body    One string per paragraph.
// -----------------------------------------------------------------------------

export const worksUnderResearch = [
  {
    title: 'चित्रकाव्य',
    stats: [{ value: '५००+', label: 'चित्रकाव्य' }],
    image: {
      src: '/images/work/chitrakavya-kamalbandh.webp',
      alt: 'कमलबंध चित्रकाव्य — पंखुड़ियों में अक्षर लिखा कमल आकार का काव्य, प्राचीन हस्तप्रत से',
    },
    body: [
      'काव्य जगत में चित्रकाव्य का प्रकार कलात्मकता और प्रतिभा की पराकाष्ठा के संयोजन से रचा जाता है। वर्तमान समय में कतिपय काव्यविशारद चित्रकाव्य का सर्जन कर रहे हैं, किन्तु श्रुतसंजीवन का यह सौभाग्य है कि प्राचीन हस्तप्रतो में सुरक्षित ५०० से अधिक विभिन्न चित्रकाव्यो के संशोधन-संपादन का अवसर मिला है। षोडश कुंडलित नागपाशबंध, सर्वतोभद्र बंध, ॐकारादि चित्रबंध, षोडशदल कमलबंध, छत्रबंध, चक्रबंध, स्वस्तिकबंध, हारबंध, शंखबंध जैसे अनेकविध चित्रकाव्यो की दुर्लभ रचनाएँ श्रुतसंजीवन के माध्यम से प्रकाशित होगी।',
    ],
  },
  {
    title: 'चित्रावली संग्रह',
    imageRight: true,
    label: 'bottom-right',
    image: {
      src: '/images/work/leshya-chitravali.webp',
      alt: 'लेश्या चित्रावली — वृक्ष और छह पुरुषों के दृष्टांत का चित्रित पत्र, प्राचीन हस्तप्रत से',
      position: 'center top',
    },
    body: [
      'प्राचीन-मध्यकालीन समय के कालखंड में भी चित्रो के माध्यम से प्रेरणा-उपदेश दिए जाते थे। इसी चित्रावली के संकलन का शुभ संकल्प श्रुतसंजीवन ने लिया है। विविध विषयो पर सृजित चित्रावलीओं का संग्रह-संशोधन और संपादन कार्य सुचारूरूप से चल रहा है। कई सारे ज्ञानागारो में से नरक संबंधी, कथा संबंधी, लेश्या संबंधी चित्रावलीओं का संचय, संशोधन और संपादन कार्य में सुसज्ज हो रहा है। अनेक पांडुलिपियों की सहायता से इस संग्रह का संशोधन चल रहा है। कुछ ही समय में इस संग्रह का प्रकाशन होगा।',
    ],
  },
  {
    title: 'वर्धमान विद्या',
    stats: [
      { value: '१५०+', label: 'प्राचीन पांडुलिपियाँ' },
      { value: '१२', label: 'ग्रंथों का संपादन' },
    ],
    image: {
      src: '/images/work/vardhaman-vidya-pata.webp',
      alt: 'वर्धमान विद्या पट — कपड़े पर चित्रित प्राचीन पट',
    },
    body: [
      'मंत्र-विद्या जगत की एक ऐसी अनोखी विद्या जिसके अधिकारी केवल वह ही जैन श्रमण है जिन्होने महानिशीथ सूत्र का योगोद्वहन किया हो। दीक्षा-प्रतिष्ठा-पदन्यास-मालारोपण आदि सभी प्रसंगो पर वर्धमान विद्या से वासक्षेप को अभिमंत्रित करके शक्तिपात किया जाता है। इस महान विद्या का संशोधन कार्य प्राचीन कल्पोक्त रीति एवं आम्नायो के अनुसार किया जा रहा है जिसमें १५० से अधिक प्राचीन पांडुलिपियों का आलंबन लिया गया है। इसके भीतर करीबन १२ प्रकाशित-अप्रकाशित ग्रंथो का संपादन कार्य चल रहा है। पाठशुद्धि-परंपराशुद्धि और छन्दःशुद्धि के माध्यम से संमार्जित वर्धमान विद्या का यह पूरा संकलन अधिकृत श्रमण गण के लिए अत्यंत उपयोगी सिद्ध होगा।',
    ],
  },
]
