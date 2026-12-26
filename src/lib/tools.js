// Phần mềm, trang web cần chuẩn bị cho từng môn, hiện ở trang Tài nguyên.
// Quản trị sửa được ở Mẫu theo mã lớp; môn nào chưa sửa thì dùng danh sách mặc định này.
// cmd: lệnh cài gõ trong Terminal (nếu có), học sinh bấm để chép.
const VSCODE = { name: "Visual Studio Code", url: "https://code.visualstudio.com/download", note: "Phần mềm viết code, có bản Windows và macOS" };
const PYTHON = { name: "Python 3.14", url: "https://www.python.org/downloads/latest/python3.14", note: "Chạy được PyQt6. Khi cài trên Windows, nhớ tích ô Add python.exe to PATH" };
const PY_EXT = { name: "Tiện ích Python cho VS Code", url: "https://marketplace.visualstudio.com/items?itemName=ms-python.python", note: "Chạy và sửa lỗi Python ngay trong VS Code" };

export const DEFAULT_TOOLS = {
  Scratch: [
    { name: "Scratch trên web", url: "https://scratch.mit.edu/projects/editor/", note: "Lập trình ngay trên trình duyệt, không cần cài" },
    { name: "Scratch cài trên máy", url: "https://scratch.mit.edu/download", note: "Dùng được khi không có mạng" },
  ],
  "Game Maker": [
    { name: "GameMaker 2", url: "https://gamemaker.io/en/download", note: "Chọn bản LTS cho Windows hoặc Mac, miễn phí để học" },
  ],
  Python: [
    PYTHON,
    VSCODE,
    PY_EXT,
    { name: "PyQt6", url: "https://pypi.org/project/PyQt6/", note: "Thư viện làm giao diện, cài bằng lệnh sau khi có Python", cmd: "pip install PyQt6" },
    { name: "Qt Designer", url: "https://build-system.fman.io/qt-designer-download", note: "Kéo thả giao diện, lưu thành file .ui" },
  ],
  JavaScript: [
    VSCODE,
    { name: "Live Server", url: "https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer", note: "Tiện ích VS Code, tự tải lại trang khi lưu code" },
    { name: "Google Chrome", url: "https://www.google.com/chrome/", note: "Trình duyệt để chạy thử và xem lỗi" },
    { name: "GitHub", url: "https://github.com/signup", note: "Tạo tài khoản để lưu code và đưa web lên mạng" },
    { name: "Firebase", url: "https://console.firebase.google.com/", note: "Khoá Intensive: đăng nhập và lưu dữ liệu" },
  ],
  "Computer Science": [
    PYTHON,
    VSCODE,
    PY_EXT,
    { name: "Google Colab", url: "https://colab.research.google.com/", note: "Khoá Advanced, Intensive: viết notebook trên web" },
    { name: "Kaggle", url: "https://www.kaggle.com/code", note: "Khoá Advanced, Intensive: lấy dữ liệu và viết notebook" },
  ],
};

// Lưu chung tài liệu với mẫu theo mã lớp, dưới khoá TOOLS: { [tên môn]: [...] }
export const TOOLS_KEY = "TOOLS";
export const toolsOf = (group, presets) => presets?.[TOOLS_KEY]?.[group] || DEFAULT_TOOLS[group] || [];
