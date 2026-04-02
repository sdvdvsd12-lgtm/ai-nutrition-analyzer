import { GoogleGenAI, Type } from "@google/genai";

// Initialize the Gemini API client
// Note: process.env.GEMINI_API_KEY is injected by Vite via define
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY as string });

export interface NutritionAnalysis {
  items: {
    name: string;
    ingredients: string;
    weight: string;
    calories: number;
  }[];
  totalCalories: number;
  comment: string;
}

export async function analyzeFoodImage(base64Image: string, mimeType: string): Promise<NutritionAnalysis> {
  try {
    const base64Data = base64Image.split(',')[1];
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          inlineData: {
            data: base64Data,
            mimeType: mimeType,
          }
        },
        "Hãy phân tích bức ảnh món ăn này. 1. Nhận diện chính xác từng loại thực phẩm/món ăn có trong ảnh. 2. Ước tính khối lượng/khẩu phần của từng món đó dựa trên kích thước khay/bát. 3. Tính toán lượng Calo cho từng món và tổng lượng Calo của cả bữa ăn này."
      ],
      config: {
        systemInstruction: "Bạn là một chuyên gia dinh dưỡng và phân tích hình ảnh. Hãy phân tích hình ảnh món ăn được cung cấp một cách chi tiết và chính xác.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING, description: "Tên món ăn" },
                  ingredients: { type: Type.STRING, description: "Thành phần chính" },
                  weight: { type: Type.STRING, description: "Khối lượng ước tính (g hoặc bát/đĩa)" },
                  calories: { type: Type.NUMBER, description: "Calo (kcal)" }
                },
                required: ["name", "ingredients", "weight", "calories"]
              }
            },
            totalCalories: { type: Type.NUMBER, description: "Tổng lượng Calo của cả bữa ăn" },
            comment: { type: Type.STRING, description: "Nhận xét ngắn gọn về độ cân bằng dinh dưỡng (ví dụ: thừa đạm, thiếu rau, hay đã cân đối)" }
          },
          required: ["items", "totalCalories", "comment"]
        }
      }
    });

    if (!response.text) {
      throw new Error("Không nhận được phản hồi từ AI.");
    }

    return JSON.parse(response.text) as NutritionAnalysis;
  } catch (error) {
    console.error("Error analyzing image:", error);
    throw error;
  }
}
