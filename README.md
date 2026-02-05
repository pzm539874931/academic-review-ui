# 📝 Academic Writing Review UI v2

**协作审稿工具** — Michael 和 Lulu 共同审阅学术文档，添加批注并互相回复。

## 🚀 快速开始

### Windows
```bash
# 双击 start.bat
# 或者命令行：
pip install -r requirements.txt
set REVIEW_WORKSPACE=D:\你的文档目录
python server.py
```

### macOS
```bash
# 首次运行需要赋予执行权限
chmod +x start.sh
./start.sh

# 或者手动：
pip3 install -r requirements.txt
export REVIEW_WORKSPACE=~/Documents/你的文档目录
python3 server.py
```

### Linux
```bash
chmod +x start.sh
./start.sh

# 或者手动：
pip3 install -r requirements.txt
export REVIEW_WORKSPACE=/home/用户名/文档目录
python3 server.py
```

然后打开浏览器访问 **http://localhost:8765**

## 📂 工作空间配置

工作空间是存放待审阅文档的目录。设置方式：

| 系统 | 命令 |
|------|------|
| Windows | `set REVIEW_WORKSPACE=D:\你的路径` |
| macOS/Linux | `export REVIEW_WORKSPACE=/你的路径` |

如果不设置，默认使用：
- Windows: `D:\OneDrive - Monash University\Moltbot-Workspace\projects\`
- macOS/Linux: `~/Documents`

## 💡 使用方法

### 审阅流程
1. 从顶部下拉菜单选择文档
2. 阅读渲染后的文档（自动从 Markdown 转换）
3. **选中任意文字** → 出现「💬 Add Comment」按钮
4. 点击按钮（或按 `C` 键）打开批注窗口
5. 选择批注类型 + 写反馈 → 提交

### 批注类型
| 类型 | 用途 |
|------|------|
| 🎨 Style | 写作风格问题（用词、语气、表达） |
| 📝 Content | 内容问题（逻辑、论证、缺失） |
| 🔤 Grammar | 语法/拼写错误 |
| ⭐ Praise | 写得好的地方 |
| 🔄 Restructure | 需要重组/重写 |

### 👥 协作功能 (v2 新增)

**作者区分：**
- 👤 **Michael**：蓝色边框，手动在 UI 上添加的批注
- 🤖 **Lulu**：紫色边框，AI 助手通过 API 添加的批注

**回复功能：**
- 点击 💬 按钮回复任意批注
- 支持对话线程，可以讨论具体问题

**筛选：**
- 按作者筛选：👤 Michael / 🤖 Lulu
- 按状态筛选：Open / Resolved
- 按类型筛选：Style / Content / Grammar / Praise / Restructure

### 快捷键
- `C` — 选中文字后快速添加批注
- `Ctrl+Enter` — 提交批注
- `Esc` — 关闭弹窗

## 🤖 API 集成

AI 助手可以通过 API 读取文档并添加审稿意见：

### API 端点
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/documents` | 列出所有可审阅文档 |
| GET | `/api/document?path=...` | 获取渲染后的文档 |
| GET | `/api/comments?path=...` | 获取文档的所有批注 |
| POST | `/api/comments?path=...` | 创建新批注（支持 `author` 字段） |
| PATCH | `/api/comments/{id}?path=...` | 更新批注 |
| DELETE | `/api/comments/{id}?path=...` | 删除批注 |
| POST | `/api/comments/{id}/replies?path=...` | 添加回复 |
| DELETE | `/api/comments/{id}/replies/{rid}?path=...` | 删除回复 |
| GET | `/api/comments/summary/all` | 全局批注汇总 |
| GET | `/api/export?path=...` | 导出为 Markdown |

### 创建批注示例
```json
POST /api/comments?path=project/draft.md
{
  "selectedText": "要标注的文字",
  "comment": "这里需要改进...",
  "type": "content",
  "author": "Lulu"
}
```

### 添加回复示例
```json
POST /api/comments/{comment_id}/replies?path=project/draft.md
{
  "text": "已根据建议修改",
  "author": "Michael"
}
```

## 📁 数据存储

批注存储在文档同目录下的 `.comments.json` 文件中：
```
project/
├── draft.md
└── draft.comments.json   ← 批注数据
```

## 🔧 依赖

- Python 3.8+
- FastAPI
- uvicorn
- python-markdown

所有依赖在 `requirements.txt` 中列出。

## 📋 系统要求

| 系统 | 要求 |
|------|------|
| Windows | Python 3.8+, 现代浏览器 |
| macOS | Python 3.8+, 现代浏览器 |
| Linux | Python 3.8+, 现代浏览器 |

## 🔄 更新日志

### v2.0 - 协作审稿
- ✨ 新增作者区分（Michael/Lulu）
- ✨ 新增回复功能
- ✨ 新增作者筛选
- 🗑️ 移除"Send to RA"功能
- 🎨 优化批注卡片样式

### v1.0 - 初始版本
- 📝 基础审稿功能
- 🎨 5种批注类型
- 📤 导出功能
