// PDF変換ツール - メインアプリケーション
class PDFConverter {
    constructor() {
        this.files = [];
        this.settings = {
            paperSize: 'A4',
            orientation: 'portrait',
            margin: 10,
            quality: 0.85,
            fileName: 'converted-document'
        };
        this.paperSizes = {
            'A3': { width: 297, height: 420 },
            'A4': { width: 210, height: 297 },
            'A5': { width: 148, height: 210 },
            'B4': { width: 250, height: 353 },
            'B5': { width: 176, height: 250 },
            'Letter': { width: 215.9, height: 279.4 },
            'Legal': { width: 215.9, height: 355.6 }
        };
        this.pdfBlob = null;
        this.init();
    }

    init() {
        // jsPDFの読み込み確認
        if (typeof window.jspdf === 'undefined') {
            console.error('jsPDF library not loaded');
            this.showError('PDFライブラリの読み込みに失敗しました。');
            return;
        }

        this.bindEvents();
        this.updateUI();
        this.loadTheme();
    }

    bindEvents() {
        // ファイル関連
        const dropZone = document.getElementById('dropZone');
        const fileInput = document.getElementById('fileInput');
        const fileSelectBtn = document.getElementById('fileSelectBtn');
        const clearFilesBtn = document.getElementById('clearFiles');

        // ドラッグ&ドロップイベント
        dropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropZone.classList.add('drag-over');
        });

        dropZone.addEventListener('dragleave', (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropZone.classList.remove('drag-over');
        });

        dropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropZone.classList.remove('drag-over');
            const files = Array.from(e.dataTransfer.files);
            this.addFiles(files);
        });

        // ファイル選択イベント
        dropZone.addEventListener('click', (e) => {
            e.preventDefault();
            fileInput.click();
        });
        
        fileSelectBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            fileInput.click();
        });

        fileInput.addEventListener('change', (e) => {
            const files = Array.from(e.target.files);
            if (files.length > 0) {
                this.addFiles(files);
            }
            // フォームをリセット
            e.target.value = '';
        });

        if (clearFilesBtn) {
            clearFilesBtn.addEventListener('click', () => this.clearFiles());
        }

        // 設定関連のイベント
        const paperSizeSelect = document.getElementById('paperSize');
        if (paperSizeSelect) {
            paperSizeSelect.addEventListener('change', (e) => {
                this.settings.paperSize = e.target.value;
                this.updatePreview();
                console.log('Paper size changed to:', e.target.value);
            });
        }

        // 向きボタンのイベント
        document.querySelectorAll('.orientation-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                this.handleOrientationChange(e);
            });
        });

        // マージンスライダー
        const marginSlider = document.getElementById('marginSlider');
        if (marginSlider) {
            marginSlider.addEventListener('input', (e) => {
                this.settings.margin = parseInt(e.target.value);
                const marginValueSpan = document.getElementById('marginValue');
                if (marginValueSpan) {
                    marginValueSpan.textContent = e.target.value;
                }
                this.updatePreview();
            });
        }

        // 品質設定
        const qualitySelect = document.getElementById('quality');
        if (qualitySelect) {
            qualitySelect.addEventListener('change', (e) => {
                this.settings.quality = parseFloat(e.target.value);
                console.log('Quality changed to:', e.target.value);
            });
        }

        // ファイル名入力
        const fileNameInput = document.getElementById('fileName');
        if (fileNameInput) {
            fileNameInput.addEventListener('input', (e) => {
                this.settings.fileName = e.target.value || 'converted-document';
            });
        }

        // 変換ボタン
        const convertBtn = document.getElementById('convertBtn');
        if (convertBtn) {
            convertBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.convertToPDF();
            });
        }

        // モーダル関連
        const closeModalBtn = document.getElementById('closeModal');
        const downloadBtn = document.getElementById('downloadBtn');
        const successModal = document.getElementById('successModal');

        if (closeModalBtn) {
            closeModalBtn.addEventListener('click', () => this.hideModal());
        }

        if (downloadBtn) {
            downloadBtn.addEventListener('click', () => this.downloadPDF());
        }

        if (successModal) {
            successModal.addEventListener('click', (e) => {
                if (e.target.classList.contains('modal')) {
                    this.hideModal();
                }
            });
        }

        // ダークモード
        const darkModeToggle = document.getElementById('darkModeToggle');
        if (darkModeToggle) {
            darkModeToggle.addEventListener('click', () => this.toggleTheme());
        }
    }

    addFiles(files) {
        const supportedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'text/html', 'text/plain'];
        let addedCount = 0;
        
        files.forEach(file => {
            if (supportedTypes.includes(file.type) || this.isValidFileExtension(file.name)) {
                if (!this.files.find(f => f.name === file.name && f.size === file.size)) {
                    this.files.push(file);
                    addedCount++;
                }
            } else {
                this.showError(`サポートされていないファイル形式: ${file.name}`);
            }
        });

        if (addedCount > 0) {
            console.log(`${addedCount} files added`);
            this.updateUI();
            this.updatePreview();
        }
    }

    isValidFileExtension(fileName) {
        const validExtensions = ['.jpg', '.jpeg', '.png', '.html', '.txt'];
        return validExtensions.some(ext => fileName.toLowerCase().endsWith(ext));
    }

    removeFile(index) {
        if (index >= 0 && index < this.files.length) {
            this.files.splice(index, 1);
            this.updateUI();
            this.updatePreview();
        }
    }

    clearFiles() {
        this.files = [];
        this.updateUI();
        this.updatePreview();
    }

    handleOrientationChange(e) {
        const target = e.currentTarget;
        document.querySelectorAll('.orientation-btn').forEach(btn => btn.classList.remove('active'));
        target.classList.add('active');
        this.settings.orientation = target.dataset.orientation;
        this.updatePreview();
        console.log('Orientation changed to:', this.settings.orientation);
    }

    updateUI() {
        const fileList = document.getElementById('fileList');
        const fileItems = document.getElementById('fileItems');
        const convertBtn = document.getElementById('convertBtn');

        if (this.files.length > 0) {
            if (fileList) fileList.style.display = 'block';
            if (convertBtn) convertBtn.disabled = false;
            
            if (fileItems) {
                fileItems.innerHTML = this.files.map((file, index) => `
                    <div class="file-item">
                        <div class="file-info">
                            <div class="file-icon">${this.getFileIcon(file.type)}</div>
                            <div>
                                <div class="file-name">${file.name}</div>
                                <div class="file-size">${this.formatFileSize(file.size)}</div>
                            </div>
                        </div>
                        <button class="file-remove" onclick="app.removeFile(${index})">×</button>
                    </div>
                `).join('');
            }
        } else {
            if (fileList) fileList.style.display = 'none';
            if (convertBtn) convertBtn.disabled = true;
        }
    }

    getFileIcon(type) {
        if (type.startsWith('image/')) return '🖼️';
        if (type === 'text/html') return '🌐';
        if (type === 'text/plain') return '📝';
        return '📄';
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    async updatePreview() {
        const previewSection = document.getElementById('previewSection');
        const previewContainer = document.getElementById('previewContainer');

        if (this.files.length === 0) {
            if (previewSection) previewSection.style.display = 'none';
            return;
        }

        if (previewSection) previewSection.style.display = 'block';
        if (!previewContainer) return;

        previewContainer.innerHTML = '';

        for (let i = 0; i < Math.min(this.files.length, 6); i++) {
            const file = this.files[i];
            const previewItem = document.createElement('div');
            previewItem.className = 'preview-item';

            if (file.type.startsWith('image/')) {
                const img = document.createElement('img');
                img.className = 'preview-image';
                img.src = URL.createObjectURL(file);
                previewItem.appendChild(img);
            } else {
                const placeholder = document.createElement('div');
                placeholder.className = 'preview-placeholder';
                placeholder.textContent = this.getFileIcon(file.type) + ' ' + file.name;
                previewItem.appendChild(placeholder);
            }

            previewContainer.appendChild(previewItem);
        }

        if (this.files.length > 6) {
            const moreItem = document.createElement('div');
            moreItem.className = 'preview-item preview-placeholder';
            moreItem.textContent = `+${this.files.length - 6} more`;
            previewContainer.appendChild(moreItem);
        }
    }

    async convertToPDF() {
        if (this.files.length === 0) {
            this.showError('変換するファイルを選択してください。');
            return;
        }

        this.showProgress();

        try {
            const { jsPDF } = window.jspdf;
            const size = this.paperSizes[this.settings.paperSize];
            
            const pdf = new jsPDF({
                orientation: this.settings.orientation,
                unit: 'mm',
                format: [size.width, size.height]
            });

            const margin = this.settings.margin;
            const pageWidth = this.settings.orientation === 'portrait' ? size.width : size.height;
            const pageHeight = this.settings.orientation === 'portrait' ? size.height : size.width;
            const contentWidth = pageWidth - (margin * 2);
            const contentHeight = pageHeight - (margin * 2);

            let isFirstPage = true;

            for (let i = 0; i < this.files.length; i++) {
                const file = this.files[i];
                
                this.updateProgress((i / this.files.length) * 100, `処理中: ${file.name}`);

                if (!isFirstPage) {
                    pdf.addPage();
                }

                try {
                    if (file.type.startsWith('image/')) {
                        await this.addImageToPDF(pdf, file, margin, contentWidth, contentHeight);
                    } else if (file.type === 'text/plain') {
                        await this.addTextToPDF(pdf, file, margin, contentWidth, contentHeight);
                    } else if (file.type === 'text/html') {
                        await this.addHtmlToPDF(pdf, file, margin, contentWidth, contentHeight);
                    }
                } catch (error) {
                    console.error(`Error processing file ${file.name}:`, error);
                    // エラーが発生しても処理を続行
                }

                isFirstPage = false;
            }

            this.pdfBlob = pdf.output('blob');
            this.updateProgress(100, '変換完了');
            
            setTimeout(() => {
                this.hideProgress();
                this.showSuccessModal();
            }, 500);

        } catch (error) {
            console.error('PDF変換エラー:', error);
            this.hideProgress();
            this.showError('PDF変換中にエラーが発生しました。');
        }
    }

    async addImageToPDF(pdf, file, margin, contentWidth, contentHeight) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => {
                try {
                    const imgRatio = img.width / img.height;
                    const contentRatio = contentWidth / contentHeight;

                    let drawWidth, drawHeight;
                    if (imgRatio > contentRatio) {
                        drawWidth = contentWidth;
                        drawHeight = contentWidth / imgRatio;
                    } else {
                        drawWidth = contentHeight * imgRatio;
                        drawHeight = contentHeight;
                    }

                    const x = margin + (contentWidth - drawWidth) / 2;
                    const y = margin + (contentHeight - drawHeight) / 2;

                    pdf.addImage(img, 'JPEG', x, y, drawWidth, drawHeight, undefined, 'FAST');
                    resolve();
                } catch (error) {
                    reject(error);
                }
            };
            img.onerror = () => reject(new Error('画像の読み込みに失敗しました'));
            img.src = URL.createObjectURL(file);
        });
    }

    async addTextToPDF(pdf, file, margin, contentWidth, contentHeight) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const text = e.target.result;
                    pdf.setFontSize(12);
                    
                    const lines = pdf.splitTextToSize(text, contentWidth);
                    const lineHeight = 7;
                    let y = margin + 15;

                    lines.forEach((line) => {
                        if (y > contentHeight + margin - lineHeight) {
                            pdf.addPage();
                            y = margin + 15;
                        }
                        pdf.text(line, margin, y);
                        y += lineHeight;
                    });

                    resolve();
                } catch (error) {
                    reject(error);
                }
            };
            reader.onerror = () => reject(new Error('テキストファイルの読み込みに失敗しました'));
            reader.readAsText(file);
        });
    }

    async addHtmlToPDF(pdf, file, margin, contentWidth, contentHeight) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const htmlContent = e.target.result;
                    const textContent = htmlContent.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
                    
                    pdf.setFontSize(12);
                    const lines = pdf.splitTextToSize(textContent, contentWidth);
                    const lineHeight = 7;
                    let y = margin + 15;

                    lines.forEach((line) => {
                        if (y > contentHeight + margin - lineHeight) {
                            pdf.addPage();
                            y = margin + 15;
                        }
                        pdf.text(line, margin, y);
                        y += lineHeight;
                    });

                    resolve();
                } catch (error) {
                    reject(error);
                }
            };
            reader.onerror = () => reject(new Error('HTMLファイルの読み込みに失敗しました'));
            reader.readAsText(file);
        });
    }

    showProgress() {
        const progressContainer = document.getElementById('progressContainer');
        const convertBtn = document.getElementById('convertBtn');
        
        if (progressContainer) progressContainer.style.display = 'block';
        if (convertBtn) convertBtn.disabled = true;
    }

    hideProgress() {
        const progressContainer = document.getElementById('progressContainer');
        const convertBtn = document.getElementById('convertBtn');
        
        if (progressContainer) progressContainer.style.display = 'none';
        if (convertBtn) convertBtn.disabled = this.files.length === 0;
    }

    updateProgress(percent, message) {
        const progressFill = document.getElementById('progressFill');
        const progressText = document.getElementById('progressText');
        
        if (progressFill) progressFill.style.width = Math.min(100, Math.max(0, percent)) + '%';
        if (progressText) progressText.textContent = message;
    }

    showSuccessModal() {
        const modal = document.getElementById('successModal');
        if (modal) {
            modal.classList.remove('hidden');
        }
    }

    hideModal() {
        const modal = document.getElementById('successModal');
        if (modal) {
            modal.classList.add('hidden');
        }
    }

    downloadPDF() {
        if (!this.pdfBlob) {
            this.showError('PDFファイルが見つかりません。');
            return;
        }

        try {
            const fileName = (this.settings.fileName || 'converted-document') + '.pdf';
            const url = URL.createObjectURL(this.pdfBlob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            a.style.display = 'none';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            this.hideModal();
        } catch (error) {
            console.error('Download error:', error);
            this.showError('ダウンロードに失敗しました。');
        }
    }

    showError(message) {
        alert(message);
        console.error('Application error:', message);
    }

    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-color-scheme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        
        document.documentElement.setAttribute('data-color-scheme', newTheme);
        localStorage.setItem('theme', newTheme);
        
        const toggleBtn = document.getElementById('darkModeToggle');
        if (toggleBtn) {
            toggleBtn.textContent = newTheme === 'dark' ? '☀️' : '🌓';
        }
    }

    loadTheme() {
        const savedTheme = localStorage.getItem('theme');
        const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        const theme = savedTheme || (prefersDark ? 'dark' : 'light');
        
        document.documentElement.setAttribute('data-color-scheme', theme);
        
        const toggleBtn = document.getElementById('darkModeToggle');
        if (toggleBtn) {
            toggleBtn.textContent = theme === 'dark' ? '☀️' : '🌓';
        }
    }
}

// グローバル変数
let app;

// アプリケーション初期化
document.addEventListener('DOMContentLoaded', () => {
    console.log('Initializing PDF Converter...');
    try {
        app = new PDFConverter();
        console.log('PDF Converter initialized successfully');
    } catch (error) {
        console.error('Failed to initialize PDF Converter:', error);
        alert('アプリケーションの初期化に失敗しました。');
    }
});

// タッチデバイス用の追加処理
if ('ontouchstart' in window) {
    document.addEventListener('touchstart', () => {}, { passive: true });
}

// ページ離脱前の確認
window.addEventListener('beforeunload', (e) => {
    if (app && app.files && app.files.length > 0) {
        e.preventDefault();
        e.returnValue = '';
    }
});

// キーボードショートカット
document.addEventListener('keydown', (e) => {
    if (!app) return;
    
    // Cmd/Ctrl + O でファイル選択
    if ((e.metaKey || e.ctrlKey) && e.key === 'o') {
        e.preventDefault();
        const fileInput = document.getElementById('fileInput');
        if (fileInput) fileInput.click();
    }
    
    // Cmd/Ctrl + Enter でPDF変換
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        const convertBtn = document.getElementById('convertBtn');
        if (convertBtn && !convertBtn.disabled) {
            app.convertToPDF();
        }
    }
    
    // Escape でモーダルを閉じる
    if (e.key === 'Escape') {
        app.hideModal();
    }
});

// iOS Safari用の特別な処理
if (/iPad|iPhone|iPod/.test(navigator.userAgent)) {
    // iOSでのファイル選択処理の改善
    document.addEventListener('DOMContentLoaded', () => {
        const fileInput = document.getElementById('fileInput');
        if (fileInput) {
            fileInput.addEventListener('change', function(e) {
                setTimeout(() => {
                    if (app && e.target.files.length > 0) {
                        app.addFiles(Array.from(e.target.files));
                    }
                }, 100);
            });
        }
    });
}