// The sidebar labels in each language. Labels without an entry, such as the names of the API modules, stay in English.
// Order: es, pt-BR, id, hi.
const labels = {
    'Getting Started': ['Primeros pasos', 'Primeiros passos', 'Memulai', 'शुरुआत करें'],
    Introduction: ['Introducción', 'Introdução', 'Pengantar', 'परिचय'],
    'Why meta-cloud-api?': [
        '¿Por qué meta-cloud-api?',
        'Por que meta-cloud-api?',
        'Mengapa meta-cloud-api?',
        'meta-cloud-api क्यों?',
    ],
    FAQ: ['Preguntas frecuentes', 'Perguntas frequentes', 'Tanya jawab', 'अक्सर पूछे जाने वाले सवाल'],
    Installation: ['Instalación', 'Instalação', 'Instalasi', 'इंस्टॉलेशन'],
    'Quick Start': ['Inicio rápido', 'Início rápido', 'Mulai cepat', 'क्विक स्टार्ट'],
    Configuration: ['Configuración', 'Configuração', 'Konfigurasi', 'कॉन्फ़िगरेशन'],
    'Build with an AI agent': [
        'Desarrollar con un agente de IA',
        'Desenvolver com um agente de IA',
        'Membangun dengan agen AI',
        'AI एजेंट के साथ बनाएं',
    ],
    'Template and Flow builder': [
        'Editor de plantillas y Flows',
        'Editor de modelos e Flows',
        'Editor template dan Flow',
        'टेम्पलेट और Flow बिल्डर',
    ],
    'Migrate from WhatsApp-Nodejs-SDK': [
        'Migrar desde WhatsApp-Nodejs-SDK',
        'Migrar do WhatsApp-Nodejs-SDK',
        'Migrasi dari WhatsApp-Nodejs-SDK',
        'WhatsApp-Nodejs-SDK से माइग्रेट करें',
    ],
    'Core Concepts': ['Conceptos básicos', 'Conceitos básicos', 'Konsep dasar', 'मूल अवधारणाएं'],
    Architecture: ['Arquitectura', 'Arquitetura', 'Arsitektur', 'आर्किटेक्चर'],
    Authentication: ['Autenticación', 'Autenticação', 'Autentikasi', 'ऑथेंटिकेशन'],
    'Error Handling': ['Manejo de errores', 'Tratamento de erros', 'Penanganan error', 'एरर हैंडलिंग'],
    'API Reference': ['Referencia de la API', 'Referência da API', 'Referensi API', 'API रेफ़रेंस'],
    'Framework Guides': ['Guías por framework', 'Guias por framework', 'Panduan framework', 'फ़्रेमवर्क गाइड'],
    'Use Cases': ['Casos de uso', 'Casos de uso', 'Contoh penggunaan', 'उपयोग के उदाहरण'],
    'Customer Support Bot': [
        'Bot de atención al cliente',
        'Bot de atendimento ao cliente',
        'Bot layanan pelanggan',
        'कस्टमर सपोर्ट बॉट',
    ],
    'E-Commerce': ['Comercio electrónico', 'E-commerce', 'E-commerce', 'ई-कॉमर्स'],
    'Marketing Campaigns': ['Campañas de marketing', 'Campanhas de marketing', 'Kampanye marketing', 'मार्केटिंग कैंपेन'],
    'Appointment Booking': ['Reserva de citas', 'Agendamento de horários', 'Pemesanan janji temu', 'अपॉइंटमेंट बुकिंग'],
    'Try the SDK': ['Probar el SDK', 'Testar o SDK', 'Coba SDK', 'SDK आज़माएं'],
    'Type Reference': ['Referencia de tipos', 'Referência de tipos', 'Referensi tipe', 'टाइप रेफ़रेंस'],
};

/** Adds the translations of the labels to a Starlight sidebar. */
export function translateSidebar(items) {
    return items.map((item) => {
        const label = labels[item.label];
        return {
            ...item,
            ...(label && { translations: { es: label[0], 'pt-BR': label[1], id: label[2], hi: label[3] } }),
            ...(item.items && { items: translateSidebar(item.items) }),
        };
    });
}
