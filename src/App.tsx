import React, { useState, useRef } from 'react';
import { Upload, ImageIcon, Activity, Utensils, Leaf, Loader2, AlertCircle, Trash2, Edit2, Save, Download, X } from 'lucide-react';
import { analyzeFoodImage, NutritionAnalysis } from './lib/gemini';
import { toPng } from 'html-to-image';

export default function App() {
  const [image, setImage] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<NutritionAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [exportedImage, setExportedImage] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Vui lòng tải lên một tệp hình ảnh hợp lệ.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      setImage(event.target?.result as string);
      setMimeType(file.type);
      setResult(null);
      setError(null);
      setIsEditing(false);
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async () => {
    if (!image || !mimeType) return;

    setLoading(true);
    setError(null);
    setIsEditing(false);
    try {
      const analysis = await analyzeFoodImage(image, mimeType);
      setResult(analysis);
    } catch (err) {
      setError('Đã xảy ra lỗi khi phân tích hình ảnh. Vui lòng thử lại.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const clearImage = () => {
    setImage(null);
    setMimeType(null);
    setResult(null);
    setError(null);
    setIsEditing(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleItemChange = (index: number, field: keyof NutritionAnalysis['items'][0], value: string | number) => {
    if (!result) return;
    const newItems = [...result.items];
    newItems[index] = { ...newItems[index], [field]: value };
    
    // Auto-recalculate total calories if calories field changed
    let newTotal = result.totalCalories;
    if (field === 'calories') {
      newTotal = newItems.reduce((sum, item) => sum + (Number(item.calories) || 0), 0);
    }

    setResult({ ...result, items: newItems, totalCalories: newTotal });
  };

  const handleResultChange = (field: keyof NutritionAnalysis, value: string | number) => {
    if (!result) return;
    setResult({ ...result, [field]: value });
  };

  const handleDownload = async () => {
    if (!exportRef.current) return;
    
    setIsDownloading(true);
    try {
      // Use html-to-image which is generally more reliable in React/Vite environments
      const dataUrl = await toPng(exportRef.current, {
        quality: 1,
        pixelRatio: 2,
        backgroundColor: '#ffffff',
        style: {
          transform: 'none', // Ensure no transforms affect the render
        }
      });
      
      setExportedImage(dataUrl);
      
      // Attempt automatic download
      try {
        const link = document.createElement('a');
        link.download = 'phan-tich-dinh-duong.png';
        link.href = dataUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } catch (downloadErr) {
        console.error('Auto-download failed:', downloadErr);
      }
    } catch (err) {
      console.error('Error generating image:', err);
      alert('Có lỗi xảy ra khi tạo ảnh. Vui lòng thử lại.');
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-12">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center">
            <Leaf className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 leading-tight">Chuyên gia Dinh dưỡng AI</h1>
            <p className="text-xs text-slate-500 font-medium">Phân tích bữa ăn qua hình ảnh</p>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 relative">
        
        {/* Left Column: Upload & Preview */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-5 border-b border-slate-100">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-slate-400" />
                Hình ảnh bữa ăn
              </h2>
            </div>
            
            <div className="p-5">
              {!image ? (
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-300 rounded-xl h-64 flex flex-col items-center justify-center text-slate-500 hover:bg-slate-50 hover:border-emerald-400 hover:text-emerald-600 transition-colors cursor-pointer"
                >
                  <Upload className="w-10 h-10 mb-3" />
                  <p className="font-medium">Nhấn để tải ảnh lên</p>
                  <p className="text-xs mt-1 opacity-70">Hỗ trợ JPG, PNG, WebP</p>
                </div>
              ) : (
                <div className="relative rounded-xl overflow-hidden bg-slate-100 border border-slate-200 group">
                  <img src={image} alt="Food preview" className="w-full h-64 object-contain" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <button 
                      onClick={clearImage}
                      className="bg-white text-red-600 p-2 rounded-lg shadow-lg hover:bg-red-50 transition-colors flex items-center gap-2 font-medium text-sm"
                    >
                      <Trash2 className="w-4 h-4" />
                      Xóa ảnh
                    </button>
                  </div>
                </div>
              )}

              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleImageUpload} 
                accept="image/*" 
                className="hidden" 
              />

              <button
                onClick={handleAnalyze}
                disabled={!image || loading}
                className={`w-full mt-5 py-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all ${
                  !image 
                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed' 
                    : loading 
                      ? 'bg-emerald-500 text-white opacity-80 cursor-wait' 
                      : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-md hover:shadow-lg'
                }`}
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Đang phân tích...
                  </>
                ) : (
                  <>
                    <Activity className="w-5 h-5" />
                    Phân tích dinh dưỡng
                  </>
                )}
              </button>

              {error && (
                <div className="mt-4 p-3 bg-red-50 text-red-700 rounded-lg flex items-start gap-2 text-sm border border-red-100">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  <p>{error}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Results */}
        <div className="lg:col-span-7">
          {result ? (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              
              {/* Summary Card */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                <div>
                  <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-1">Tổng lượng Calo</h3>
                  <div className="flex items-baseline gap-2">
                    {isEditing ? (
                      <input 
                        type="number" 
                        value={result.totalCalories} 
                        onChange={(e) => handleResultChange('totalCalories', Number(e.target.value))}
                        className="text-4xl font-bold text-slate-900 w-28 border-b-2 border-emerald-500 focus:outline-none bg-emerald-50 px-1 rounded"
                      />
                    ) : (
                      <span className="text-4xl font-bold text-slate-900">{result.totalCalories}</span>
                    )}
                    <span className="text-lg font-medium text-slate-500">kcal</span>
                  </div>
                </div>
                <div className="flex-1 bg-emerald-50 border border-emerald-100 rounded-xl p-4 text-emerald-800 text-sm leading-relaxed w-full">
                  <strong className="block mb-1 text-emerald-900 flex items-center gap-1.5">
                    <Activity className="w-4 h-4" /> Nhận xét:
                  </strong>
                  {isEditing ? (
                    <textarea 
                      value={result.comment}
                      onChange={(e) => handleResultChange('comment', e.target.value)}
                      className="w-full bg-white border border-emerald-200 rounded p-2 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-emerald-800"
                      rows={3}
                    />
                  ) : (
                    result.comment
                  )}
                </div>
              </div>

              {/* Table Card */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <Utensils className="w-5 h-5 text-slate-400" />
                    <h2 className="text-lg font-semibold">Chi tiết món ăn</h2>
                  </div>
                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <button 
                      onClick={() => setIsEditing(!isEditing)}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1.5 transition-colors ${
                        isEditing ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {isEditing ? <><Save className="w-4 h-4" /> Lưu</> : <><Edit2 className="w-4 h-4" /> Chỉnh sửa</>}
                    </button>
                    <button 
                      onClick={handleDownload}
                      disabled={isDownloading || isEditing}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1.5 transition-colors ${
                        isDownloading || isEditing 
                          ? 'bg-slate-100 text-slate-400 cursor-not-allowed' 
                          : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                      }`}
                    >
                      {isDownloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                      Tải ảnh
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-slate-600 font-medium border-b border-slate-200">
                      <tr>
                        <th className="px-5 py-4">Tên món ăn</th>
                        <th className="px-5 py-4">Thành phần chính</th>
                        <th className="px-5 py-4">Khối lượng</th>
                        <th className="px-5 py-4 text-right">Calo (kcal)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {result.items.map((item, index) => (
                        <tr key={index} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-5 py-4 font-medium text-slate-900">
                            {isEditing ? (
                              <input 
                                type="text" 
                                value={item.name} 
                                onChange={(e) => handleItemChange(index, 'name', e.target.value)}
                                className="w-full border-b border-slate-300 focus:border-emerald-500 focus:outline-none bg-transparent px-1 py-0.5"
                              />
                            ) : item.name}
                          </td>
                          <td className="px-5 py-4 text-slate-600">
                            {isEditing ? (
                              <input 
                                type="text" 
                                value={item.ingredients} 
                                onChange={(e) => handleItemChange(index, 'ingredients', e.target.value)}
                                className="w-full border-b border-slate-300 focus:border-emerald-500 focus:outline-none bg-transparent px-1 py-0.5"
                              />
                            ) : item.ingredients}
                          </td>
                          <td className="px-5 py-4 text-slate-600 whitespace-nowrap">
                            {isEditing ? (
                              <input 
                                type="text" 
                                value={item.weight} 
                                onChange={(e) => handleItemChange(index, 'weight', e.target.value)}
                                className="w-full border-b border-slate-300 focus:border-emerald-500 focus:outline-none bg-transparent px-1 py-0.5"
                              />
                            ) : item.weight}
                          </td>
                          <td className="px-5 py-4 text-right font-semibold text-slate-900">
                            {isEditing ? (
                              <input 
                                type="number" 
                                value={item.calories} 
                                onChange={(e) => handleItemChange(index, 'calories', Number(e.target.value))}
                                className="w-16 text-right border-b border-slate-300 focus:border-emerald-500 focus:outline-none bg-transparent px-1 py-0.5"
                              />
                            ) : item.calories}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          ) : (
            <div className="h-full min-h-[400px] bg-white rounded-2xl border border-slate-200 border-dashed flex flex-col items-center justify-center text-slate-400 p-8 text-center">
              <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                <Utensils className="w-8 h-8 text-slate-300" />
              </div>
              <h3 className="text-lg font-medium text-slate-900 mb-2">Chưa có dữ liệu phân tích</h3>
              <p className="max-w-sm text-sm leading-relaxed">
                Hãy tải lên một bức ảnh bữa ăn của bạn và nhấn "Phân tích dinh dưỡng" để xem chi tiết thành phần và lượng calo.
              </p>
            </div>
          )}
        </div>

      </main>

      {/* Hidden Export Container for Image Generation */}
      {result && image && (
        <div className="absolute left-[-10000px] top-[-10000px]">
          <div ref={exportRef} className="w-[1400px] bg-white p-8 font-sans text-slate-900" style={{ width: '1400px' }}>
            <div className="grid grid-cols-12 gap-8">
              {/* Left Side: Image */}
              <div className="col-span-5 flex flex-col">
                <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 flex-1 flex items-center justify-center min-h-[500px]">
                  <img src={image} alt="Food" className="w-full h-full object-contain max-h-[800px]" />
                </div>
              </div>

              {/* Right Side: Analysis */}
              <div className="col-span-7 flex flex-col gap-6">
                <div className="bg-slate-50 rounded-2xl border border-slate-200 p-6 flex flex-col gap-4">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-1">Tổng lượng Calo</h3>
                    <div className="flex items-baseline gap-2">
                      <span className="text-4xl font-bold text-slate-900">{result.totalCalories}</span>
                      <span className="text-lg font-medium text-slate-500">kcal</span>
                    </div>
                  </div>
                  <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4 text-emerald-800 text-sm leading-relaxed">
                    <strong className="block mb-1 text-emerald-900 flex items-center gap-1.5">
                      <Activity className="w-4 h-4" /> Nhận xét:
                    </strong>
                    {result.comment}
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                  <div className="p-4 border-b border-slate-100 flex items-center gap-2 bg-slate-50">
                    <Utensils className="w-5 h-5 text-slate-500" />
                    <h2 className="text-lg font-semibold text-slate-800">Chi tiết món ăn</h2>
                  </div>
                  <table className="w-full text-left text-sm">
                    <thead className="bg-white text-slate-500 font-medium border-b border-slate-200">
                      <tr>
                        <th className="px-5 py-3">Tên món ăn</th>
                        <th className="px-5 py-3">Thành phần chính</th>
                        <th className="px-5 py-3">Khối lượng</th>
                        <th className="px-5 py-3 text-right">Calo (kcal)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {result.items.map((item, index) => (
                        <tr key={index}>
                          <td className="px-5 py-3 font-medium text-slate-900">{item.name}</td>
                          <td className="px-5 py-3 text-slate-600">{item.ingredients}</td>
                          <td className="px-5 py-3 text-slate-600">{item.weight}</td>
                          <td className="px-5 py-3 text-right font-semibold text-slate-900">{item.calories}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Export Modal Fallback */}
      {exportedImage && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="font-semibold text-slate-800">Ảnh báo cáo đã sẵn sàng</h3>
              <button onClick={() => setExportedImage(null)} className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-lg transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto bg-slate-100 flex justify-center">
              <img src={exportedImage} alt="Exported report" className="max-w-full h-auto shadow-sm border border-slate-200" />
            </div>
            <div className="p-4 border-t border-slate-100 bg-white text-sm text-slate-600 text-center">
              <p className="mb-3 text-base">Nếu ảnh không tự động tải về, hãy <strong>chuột phải (hoặc nhấn giữ)</strong> vào ảnh trên và chọn <strong>"Lưu ảnh thành..."</strong> (Save image as...)</p>
              <div className="flex justify-center gap-3">
                <a 
                  href={exportedImage} 
                  download="phan-tich-dinh-duong.png"
                  className="px-6 py-2 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 transition-colors flex items-center gap-2"
                >
                  <Download className="w-4 h-4" /> Tải xuống thủ công
                </a>
                <button 
                  onClick={() => setExportedImage(null)}
                  className="px-6 py-2 bg-slate-200 text-slate-800 rounded-lg font-medium hover:bg-slate-300 transition-colors"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
