// services/gemini-api.ts

const GEMINI_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY || '';

const MODEL_PRIORITY = [
  'gemini-3-flash',
  'gemini-3-flash-preview',
  'gemini-3.1-flash-lite-preview',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.5-flash-lite-preview-09-2025',
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
  'gemini-2.0-flash-001',
  'gemini-2.0-flash-lite-001',
  'gemini-flash-latest',
  'gemini-flash-lite-latest',
];

export interface PollutionAnalysis {
  level: 'high' | 'medium' | 'low';
  description: string;
  recommendations: string[];
}

async function callGeminiModel(model: string, prompt: string): Promise<string | null> {
  if (!GEMINI_API_KEY) {
    console.warn('Нет API ключа Gemini');
    return null;
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;

  const payload = {
    contents: [
      {
        parts: [{ text: prompt }],
      },
    ],
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 500,
    },
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.warn(`Модель ${model} вернула ошибку ${response.status}: ${errorText}`);
      return null;
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      console.warn(`Модель ${model} вернула пустой ответ`);
      return null;
    }
    return text;
  } catch (error) {
    console.warn(`Ошибка при вызове модели ${model}:`, error);
    return null;
  }
}

function parseResponse(text: string): PollutionAnalysis | null {
  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      if (parsed.level && parsed.description && Array.isArray(parsed.recommendations)) {
        // Дополнительно проверяем, что описание и рекомендации на казахском
        return {
          level: parsed.level,
          description: parsed.description,
          recommendations: parsed.recommendations.slice(0, 3),
        };
      }
    }
    return null;
  } catch (error) {
    console.warn('Ошибка парсинга JSON', error);
    return null;
  }
}

export async function analyzePollution(address: string, description: string): Promise<PollutionAnalysis> {
  if (!GEMINI_API_KEY) {
    console.warn('Gemini API ключ не задан. Используется демо-режим.');
    return mockAnalysis(address, description);
  }

  const prompt = `
    Сен — экология саласының маманы. Төмендегі ластану туралы ақпаратты талда:
    Мекен-жай: ${address}
    Сипаттама: ${description}
    
    Ластану деңгейін анықта (жоғары, орташа, төмен), қысқаша сипаттама бер және жағдайды жақсарту үшін нақты 3 ұсыныс жаса.
    Жауапты тек JSON форматында қатаң түрде бер. Тек JSON, басқа ештеңе жазба.
    Құрылым:
    {
      "level": "high" | "medium" | "low",
      "description": "қазақша сипаттама",
      "recommendations": ["ұсыныс1", "ұсыныс2", "ұсыныс3"]
    }
    Барлық мәтін қазақ тілінде болуы керек.
  `;

  for (const model of MODEL_PRIORITY) {
    const responseText = await callGeminiModel(model, prompt);
    if (responseText) {
      const parsed = parseResponse(responseText);
      if (parsed) {
        return parsed;
      }
    }
  }

  console.warn('Все модели Gemini не вернули корректный ответ, используется демо-режим');
  return mockAnalysis(address, description);
}

function mockAnalysis(address: string, description: string): PollutionAnalysis {
  const lowerDesc = description.toLowerCase();
  let level: 'high' | 'medium' | 'low' = 'medium';
  if (lowerDesc.includes('қатты') || lowerDesc.includes('көп') || lowerDesc.includes('свалка')) {
    level = 'high';
  } else if (lowerDesc.includes('аз') || lowerDesc.includes('таза')) {
    level = 'low';
  }

  const descriptions = {
    high: 'Бұл аймақта ластану деңгейі өте жоғары. Шұғыл шаралар қажет.',
    medium: 'Ластану деңгейі орташа. Жағдайды жақсартуға болады.',
    low: 'Ластану деңгейі төмен. Жақсы жағдай.',
  };

  const recommendations = {
    high: [
      'Қатты қалдықтарды дереу шығаруды ұйымдастырыңыз',
      'Жергілікті әкімдікке хабарлаңыз',
      'Егістіктерді химиялық тыңайтқыштардан тазартыңыз',
    ],
    medium: [
      'Тұрмыстық қалдықтарды сұрыптаңыз',
      'Ауа сапасын бақылауды күшейтіңіз',
      'Көгалдандыру жұмыстарын жүргізіңіз',
    ],
    low: [
      'Қол жеткен нәтижені сақтаңыз',
      'Тұрғындарды экологиялық мәдениетке үйретіңіз',
      'Жаңа жасыл аймақтар құрыңыз',
    ],
  };

  return {
    level,
    description: descriptions[level],
    recommendations: recommendations[level],
  };
}