/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Upload, 
  Zap, 
  Smartphone, 
  Download, 
  Sparkles,
  CheckCircle2,
  X,
  Loader2,
  Image as ImageIcon,
  RotateCcw,
  FolderOpen,
  Settings,
  HardDrive
} from 'lucide-react';

const FeatureItem = ({ title, description, emoji }: { title: string, description: string, emoji: string }) => (
  <motion.div 
    initial={{ opacity: 0, y: 20 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    className="flex gap-3 items-start p-1"
  >
    <div className="shrink-0 w-10 h-10 bg-white rounded-xl flex items-center justify-center text-lg shadow-sm border border-slate-100">
      {emoji}
    </div>
    <div>
      <h4 className="font-bold text-base mb-0.5 text-slate-800">{title}</h4>
      <p className="text-slate-500 text-xs leading-tight">{description}</p>
    </div>
  </motion.div>
);

export default function App() {
  const [progress, setProgress] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [directoryHandle, setDirectoryHandle] = useState<any | null>(null);
  const [directoryName, setDirectoryName] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('my_custom_icon');
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadSectionRef = useRef<HTMLElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setUploadedImage(reader.result as string);
        // Reset generation state when new image is uploaded
        setIsGenerating(false);
        setProgress(0);
        setShowSuccess(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const triggerUpload = () => {
    fileInputRef.current?.click();
  };

  const startGeneration = () => {
    if (!uploadedImage) {
      alert('먼저 이미지를 업로드해주세요!');
      return;
    }
    
    setIsGenerating(true);
    setProgress(0);
    setShowSuccess(false);
  };

  useEffect(() => {
    if (isGenerating && progress < 100) {
      const timer = setTimeout(() => {
        setProgress(prev => {
          const next = prev + Math.floor(Math.random() * 10) + 2;
          return next > 100 ? 100 : next;
        });
      }, 150);
      return () => clearTimeout(timer);
    } else if (progress === 100) {
      setTimeout(() => {
        setIsGenerating(false);
        setShowSuccess(true);
      }, 500);
    }
  }, [isGenerating, progress]);

  const selectDirectory = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    try {
      if (typeof (window as any).showDirectoryPicker === 'function') {
        const handle = await (window as any).showDirectoryPicker({
          mode: 'readwrite'
        });
        
        // Check for permission explicitly
        const permission = await handle.queryPermission({ mode: 'readwrite' });
        if (permission !== 'granted') {
          const request = await handle.requestPermission({ mode: 'readwrite' });
          if (request !== 'granted') {
            alert('폴더 쓰기 권한이 거부되었습니다. 파일을 저장할 수 없습니다.');
            return;
          }
        }

        setDirectoryHandle(handle);
        setDirectoryName(handle.name);
      } else {
        alert('이 브라우저 또는 환경(iframe 등)에서는 폴더 선택 기능을 지원하지 않습니다. 크롬/엣지 브라우저를 사용하시거나, 파일을 다운로드한 후 직접 이동해 주세요.');
      }
    } catch (err: any) {
      if (err.name === 'AbortError') return;
      
      console.error('Directory selection failed:', err);
      if (err.name === 'SecurityError') {
        alert('보안 정책으로 인해 폴더 선택이 차단되었습니다. 브라우저 설정이나 직접 다운로드를 이용해 주세요.');
      } else {
        alert(`폴더를 선택할 수 없습니다: ${err.message}`);
      }
    }
  };

  const handleDownload = async (format: 'shortcut' | 'ico') => {
    setIsDownloading(true);
    
    try {
      let blob: Blob;
      let finalFileName = `${fileName}.${format}`;

      if (format === 'shortcut') {
        const shortcutContent = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>WFWorkflowActions</key>
	<array/>
	<key>WFWorkflowClientVersion</key>
	<string>1200</string>
	<key>WFWorkflowIcon</key>
	<dict>
		<key>WFWorkflowIconImageData</key>
		<data>${uploadedImage?.split(',')[1] || ''}</data>
	</dict>
	<key>WFWorkflowName</key>
	<string>${fileName}</string>
</dict>
</plist>`;
        blob = new Blob([shortcutContent], { type: 'application/octet-stream' });
      } else {
        // ICO conversion
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const img = new Image();
        
        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = reject;
          img.src = uploadedImage || '';
        });

        // Set to standard icon size (256x256)
        canvas.width = 256;
        canvas.height = 256;
        ctx?.drawImage(img, 0, 0, 256, 256);
        
        const pngBlob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
        if (!pngBlob) throw new Error('Failed to create PNG blob');
        
        const pngArrayBuffer = await pngBlob.arrayBuffer();
        const pngUint8Array = new Uint8Array(pngArrayBuffer);
        
        // ICO Header (6 bytes) + Directory (16 bytes)
        const icoHeader = new Uint8Array(22);
        const view = new DataView(icoHeader.buffer);
        
        // Header
        view.setUint16(0, 0, true); // Reserved
        view.setUint16(2, 1, true); // Type (1 for ICO)
        view.setUint16(4, 1, true); // Count (1 image)
        
        // Directory Entry
        view.setUint8(6, 0); // Width (0 = 256)
        view.setUint8(7, 0); // Height (0 = 256)
        view.setUint8(8, 0); // Color count
        view.setUint8(9, 0); // Reserved
        view.setUint16(10, 1, true); // Planes
        view.setUint16(12, 32, true); // BPP
        view.setUint32(14, pngUint8Array.length, true); // Size
        view.setUint32(18, 22, true); // Offset
        
        const icoData = new Uint8Array(icoHeader.length + pngUint8Array.length);
        icoData.set(icoHeader);
        icoData.set(pngUint8Array, 22);
        
        blob = new Blob([icoData], { type: 'image/x-icon' });
      }

      // Simulate processing time
      await new Promise(resolve => setTimeout(resolve, 1000));

      let savedSuccessfully = false;

      if (directoryHandle) {
        try {
          const fileHandle = await directoryHandle.getFileHandle(finalFileName, { create: true });
          const writable = await fileHandle.createWritable();
          await writable.write(blob);
          await writable.close();
          savedSuccessfully = true;
        } catch (err) {
          console.error('Failed to save to directory:', err);
          alert('지정된 경로에 저장하는 데 실패했습니다. 일반 다운로드로 진행합니다.');
        }
      }

      if (!savedSuccessfully) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = finalFileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }

      setIsDownloading(false);
      alert(savedSuccessfully 
        ? `지정한 경로(${directoryName})에 ${finalFileName} 파일이 저장되었습니다!` 
        : `${finalFileName} 파일 다운로드가 시작되었습니다!`);

    } catch (error) {
      console.error('Download failed:', error);
      setIsDownloading(false);
      alert('파일 저장 중 오류가 발생했습니다.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col font-sans">
      {/* Hidden File Input */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleImageUpload} 
        accept="image/*" 
        className="hidden" 
      />

      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-screen-xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5 group cursor-pointer" onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}>
            <div className="w-9 h-9 gradient-accent icon-radius flex items-center justify-center text-white font-black text-sm shadow-lg shadow-blue-500/20 rotate-[-3deg] group-hover:rotate-0 transition-transform duration-300">
              D
            </div>
            <span className="font-black text-2xl tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-[#007AFF] via-[#5856D6] to-[#AF52DE]">
              단축콘
            </span>
          </div>
          <button 
            onClick={() => window.location.reload()}
            className="bg-black text-white px-5 py-2 rounded-full text-sm font-semibold hover:bg-slate-800 transition-all active:scale-95 flex items-center gap-2"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            새로고침
          </button>
        </div>
      </nav>

      <main className="flex-grow">
        {/* Hero Section */}
        <section className="pt-8 pb-4 px-6 text-center overflow-hidden">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-xl mx-auto"
          >
            <span className="inline-block px-3 py-1 mb-4 text-[10px] font-bold tracking-widest text-blue-600 bg-blue-50 rounded-full uppercase">
              NEW VERSION 2.0
            </span>
            <p className="text-slate-500 text-base mb-4 font-light leading-relaxed max-w-md mx-auto">
              이미지를 업로드하고 단 몇 초 만에 커스텀 단축어 아이콘을 생성하세요.
            </p>
          </motion.div>
        </section>

        {/* Upload & Preview Section */}
        <section ref={uploadSectionRef} className="py-6 px-6 bg-white relative">
          <div className="max-w-3xl mx-auto grid md:grid-cols-2 gap-6 items-center">
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-slate-900">어떻게 만드나요?</h2>
              
              {/* Upload Area */}
              <motion.div 
                onClick={triggerUpload}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className={`border-2 border-dashed rounded-[2rem] p-6 flex flex-col items-center justify-center transition-all cursor-pointer group ${uploadedImage ? 'border-green-400 bg-green-50/30' : 'border-slate-200 bg-slate-50 hover:border-blue-400 hover:bg-blue-50/30'}`}
              >
                <div className={`w-12 h-12 rounded-xl ios-shadow flex items-center justify-center mb-4 transition-all ${uploadedImage ? 'bg-green-500 shadow-green-200' : 'bg-white group-hover:shadow-blue-200'}`}>
                  {uploadedImage ? <CheckCircle2 className="h-6 w-6 text-white" /> : <Upload className="h-6 w-6 text-blue-500" />}
                </div>
                <p className="font-bold text-base text-slate-700">
                  {uploadedImage ? '이미지 교체하기' : '이미지 업로드'}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  {uploadedImage ? '다른 이미지를 선택하려면 클릭하세요' : '드래그 앤 드롭 또는 클릭'}
                </p>
              </motion.div>

              {uploadedImage && !showSuccess && (
                <motion.button
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  onClick={startGeneration}
                  disabled={isGenerating}
                  className="w-full bg-indigo-600 text-white py-5 rounded-2xl font-bold text-lg shadow-lg shadow-indigo-100 flex items-center justify-center gap-3 disabled:opacity-50"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      생성 중...
                    </>
                  ) : (
                    <>
                      <Zap className="w-5 h-5 fill-white" />
                      아이콘 생성하기
                    </>
                  )}
                </motion.button>
              )}
            </div>

            {/* Live Preview UI (Galaxy Style with Premium Metallic Frame) */}
            <div className="flex justify-center">
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                className="relative p-[1.5px] bg-gradient-to-br from-slate-300 via-slate-600 to-slate-400 rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.3)] w-full max-w-[300px] aspect-[9/19] flex flex-col"
              >
                {/* Outer Metallic Bezel */}
                <div className="absolute inset-0 rounded-[2.5rem] border-[4px] border-slate-800/95 shadow-inner pointer-events-none"></div>
                
                {/* Inner Screen Container */}
                <div className="relative bg-slate-100 rounded-[2.2rem] p-4 w-full h-full overflow-hidden flex flex-col border border-black/10">
                  {/* Galaxy Hole-punch Camera */}
                  <div className="absolute top-3 left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-slate-900 rounded-full z-10 shadow-inner"></div>
                  
                  <p className="text-[9px] font-black text-slate-400 text-center mb-2 tracking-widest uppercase mt-1">GALAXY PREVIEW</p>
                  
                  {/* Top Featured Icon (Single large preview) */}
                  <div className="flex justify-center mb-4">
                    <motion.div 
                      animate={uploadedImage ? { scale: [1, 1.05, 1] } : {}}
                      transition={{ repeat: Infinity, duration: 3 }}
                      className="flex flex-col items-center gap-1"
                    >
                      <div className="w-20 h-20 icon-radius flex items-center justify-center ring-4 ring-white shadow-2xl overflow-hidden gradient-accent">
                        {uploadedImage ? (
                          <img src={uploadedImage} alt="Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        ) : (
                          <Sparkles className="h-10 w-10 text-white" />
                        )}
                      </div>
                      <div className="h-1 w-12 bg-slate-200 rounded-full"></div>
                    </motion.div>
                  </div>

                  {/* Main Icon Grid (5 icons arranged) */}
                  <div className="grid grid-cols-4 gap-x-4 gap-y-4 px-2">
                    {/* Current Icon */}
                    <div className="flex flex-col items-center gap-1.5">
                      <div className="w-12 h-12 gradient-accent icon-radius flex items-center justify-center ring-2 ring-white shadow-md overflow-hidden">
                        {uploadedImage ? (
                          <img src={uploadedImage} alt="Current" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        ) : (
                          <Sparkles className="h-6 w-6 text-white" />
                        )}
                      </div>
                      <span className="text-[9px] font-bold text-slate-800 truncate w-full text-center">단축콘</span>
                    </div>

                    {/* 4 Mock Previous Icons */}
                    {[
                      { color: 'bg-blue-400', emoji: '🎵' },
                      { color: 'bg-emerald-400', emoji: '📸' },
                      { color: 'bg-amber-400', emoji: '🎮' },
                      { color: 'bg-rose-400', emoji: '❤️' }
                    ].map((icon, i) => (
                      <div key={`prev-${i}`} className="flex flex-col items-center gap-1.5">
                        <div className={`w-12 h-12 ${icon.color} icon-radius flex items-center justify-center ring-2 ring-white shadow-sm`}>
                          <span className="text-lg">{icon.emoji}</span>
                        </div>
                        <div className="h-1 w-8 bg-slate-200 rounded-full"></div>
                      </div>
                    ))}

                    {/* Empty placeholders to fill the grid */}
                    {[...Array(7)].map((_, i) => (
                      <div key={`empty-${i}`} className="flex flex-col items-center gap-1.5 opacity-20">
                        <div className="w-12 h-12 bg-slate-300 icon-radius"></div>
                        <div className="h-1 w-8 bg-slate-300 rounded-full"></div>
                      </div>
                    ))}
                  </div>

                  {/* Android Navigation Bar */}
                  <div className="mt-auto flex justify-center gap-12 pb-2 opacity-30">
                    <div className="w-4 h-4 border-2 border-slate-400 rounded-sm rotate-45"></div>
                    <div className="w-4 h-4 border-2 border-slate-400 rounded-full"></div>
                    <div className="w-4 h-4 border-2 border-slate-400 rounded-md"></div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Generation & Export Section */}
        <AnimatePresence>
          {(isGenerating || showSuccess) && (
            <motion.section 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="py-8 px-6 bg-slate-50 overflow-hidden"
            >
              <div className="max-w-md mx-auto text-center">
                <motion.div 
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="mb-6 inline-flex items-center justify-center p-3 bg-white rounded-2xl shadow-sm border border-slate-100"
                >
                  {showSuccess ? <CheckCircle2 className="h-5 w-5 text-green-500" /> : <Zap className="h-5 w-5 text-indigo-500 fill-indigo-500" />}
                  <span className="ml-2 font-bold text-slate-800 text-sm">
                    {showSuccess ? '생성 완료!' : '원클릭 아이콘 생성'}
                  </span>
                </motion.div>
                
                <h3 className="text-2xl font-bold mb-3 text-slate-900">
                  {showSuccess ? '이제 아이콘을 적용하세요' : '단축어 파일로 즉시 내보내기'}
                </h3>
                
                <div className="mb-6 space-y-3 text-left">
                  <div className="flex flex-col items-start gap-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider ml-1">파일 이름 및 저장 위치 (하드디스크)</label>
                    <div className="flex gap-2 w-full">
                      <input 
                        type="text" 
                        value={fileName}
                        onChange={(e) => setFileName(e.target.value)}
                        placeholder="아이콘 이름 입력"
                        className="flex-1 bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                      />
                      <button 
                        type="button"
                        onClick={selectDirectory}
                        title={directoryName || '저장할 폴더 선택'}
                        className="shrink-0 flex items-center justify-center gap-2 px-4 bg-slate-100 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-200 hover:text-indigo-600 transition-all"
                      >
                        <HardDrive className="w-4 h-4" />
                        <span className="text-xs font-bold whitespace-nowrap">
                          {directoryName ? '변경' : '폴더 선택'}
                        </span>
                      </button>
                    </div>
                    {directoryName ? (
                      <p className="text-[10px] text-slate-500 ml-1 flex items-center gap-1">
                        <span className="text-indigo-500 font-bold">저장 위치:</span> 
                        <span className="bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-100 text-indigo-700 font-mono">
                          {directoryName}/
                        </span>
                      </p>
                    ) : (
                      <p className="text-[10px] text-slate-400 ml-1">
                        * 폴더를 선택하면 생성 즉시 해당 위치에 저장됩니다.
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  <motion.div 
                    onClick={showSuccess ? () => handleDownload('ico') : undefined}
                    className={`rounded-2xl p-5 text-white flex items-center justify-between ios-shadow relative overflow-hidden transition-all ${showSuccess ? 'bg-indigo-600 cursor-pointer hover:bg-indigo-700 active:scale-95' : 'bg-slate-200'}`}
                  >
                    <div className="flex items-center gap-4 relative z-10">
                      <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                        {isDownloading ? <Loader2 className="w-5 h-5 animate-spin" /> : <ImageIcon className="h-5 w-5 text-white" />}
                      </div>
                      <div className="text-left">
                        <p className="text-[10px] font-medium opacity-70 mb-0.5 uppercase">Windows / Web</p>
                        <p className="font-bold text-sm">{fileName}.ico 저장</p>
                      </div>
                    </div>
                    <div className="text-xs font-mono font-bold relative z-10">
                      {showSuccess ? 'SAVE ICO' : `${progress}%`}
                    </div>
                    {!showSuccess && (
                      <motion.div 
                        className="absolute inset-0 bg-indigo-500/20 origin-left"
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: progress / 100 }}
                        transition={{ duration: 0.1 }}
                      />
                    )}
                  </motion.div>

                  <motion.div 
                    onClick={showSuccess ? () => handleDownload('shortcut') : undefined}
                    className={`rounded-2xl p-5 text-white flex items-center justify-between ios-shadow relative overflow-hidden transition-all ${showSuccess ? 'bg-green-600 cursor-pointer hover:bg-green-700 active:scale-95' : 'bg-slate-200'}`}
                  >
                    <div className="flex items-center gap-4 relative z-10">
                      <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                        {isDownloading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="h-5 w-5 text-white" />}
                      </div>
                      <div className="text-left">
                        <p className="text-[10px] font-medium opacity-70 mb-0.5 uppercase">iOS / macOS</p>
                        <p className="font-bold text-sm">{fileName}.shortcut 저장</p>
                      </div>
                    </div>
                    <div className="text-xs font-mono font-bold relative z-10">
                      {showSuccess ? 'SAVE SHORTCUT' : `${progress}%`}
                    </div>
                    {!showSuccess && (
                      <motion.div 
                        className="absolute inset-0 bg-green-500/20 origin-left"
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: progress / 100 }}
                        transition={{ duration: 0.1 }}
                      />
                    )}
                  </motion.div>
                </div>
                
                {showSuccess && (
                  <button 
                    onClick={() => {
                      setUploadedImage(null);
                      setShowSuccess(false);
                      setProgress(0);
                    }}
                    className="mt-8 text-slate-400 font-medium flex items-center justify-center gap-2 mx-auto hover:text-slate-600"
                  >
                    <X className="w-4 h-4" />
                    처음부터 다시 만들기
                  </button>
                )}
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        {/* Benefits Grid */}
        <section className="py-8 px-6 bg-white">
          <div className="max-w-3xl mx-auto">
            <div className="grid md:grid-cols-3 gap-4">
              <FeatureItem 
                emoji="⚡️"
                title="압도적으로 빠른 속도"
                description="이미지 선택부터 아이콘 적용까지 1분이면 충분합니다."
              />
              <FeatureItem 
                emoji="🎨"
                title="쉬운 커스터마이징"
                description="원하는 이미지를 아이콘 규격에 맞춰 자동으로 크롭하고 보정합니다."
              />
              <FeatureItem 
                emoji="🍎"
                title="iOS 네이티브 완벽 호환"
                description="애플 단축어(Shortcuts) 앱과 연동되어 순정 아이콘처럼 작동합니다."
              />
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="py-6 px-6 border-t border-slate-100 bg-white">
        <div className="max-w-screen-xl mx-auto text-center">
          <div className="flex items-center justify-center gap-2 mb-6 opacity-40 grayscale hover:grayscale-0 hover:opacity-100 transition-all cursor-pointer" onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}>
            <div className="w-6 h-6 gradient-accent icon-radius flex items-center justify-center text-white font-black text-[8px]">
              D
            </div>
            <span className="font-bold text-sm tracking-tight text-slate-900">단축콘 <span className="text-[10px] font-medium text-slate-400 ml-1">by gicli</span></span>
          </div>
          
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs text-slate-400 font-semibold mb-6">
            <a href="#" className="hover:text-slate-900 transition-colors">이용약관</a>
            <a href="#" className="hover:text-slate-900 transition-colors">개인정보처리방침</a>
            <a href="#" className="hover:text-slate-900 transition-colors">고객지원</a>
          </div>
          
          <p className="text-xs text-slate-300 font-medium tracking-wide">
            © 2023 Danchuk-con Studio. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
