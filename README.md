# 📝 Academic Writing Review UI

交互式学术写作审阅工具 — 让 Michael 审阅 RA 的论文交付物，选中文字添加批注，RA 可以读取反馈并改进。

## 🚀 启动

**一键启动：**
```
双击 start.bat
```

**或手动：**
```bash
pip install -r requirements.txt
python server.py
```

然后打开浏览器访问 **http://localhost:8765**

## 📂 配置工作空间

默认文档目录：
```
D:\OneDrive - Monash University\Moltbot-Workspace\projects\
```

修改环境变量 `REVIEW_WORKSPACE` 可自定义：
```bash
set REVIEW_WORKSPACE=C:\your\path
python server.py
```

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
| ⭐ Praise | 写得好的地方（让 RA 知道什么是对的） |
| 🔄 Restructure | 需要重组/重写 |

### 快捷键
- `C` — 选中文字后快速添加批注
- `Ctrl+Enter` — 提交批注
- `Esc` — 关闭弹窗

### 管理批注
- 侧栏可按类型/状态过滤
- 点击批注卡片跳转到对应文字
- ✅ 标记为已解决 / 🗑 删除
- 📤 导出为 Markdown 文件

## 🤖 RA 集成

批注存储在文档同目录下的 `.comments.json` 文件中。RA 可以：

1. **读取 JSON 文件** — 获取所有反馈
2. **通过 API** — `GET /api/comments?path=...`
3. **导出 Markdown** — `GET /api/export?path=...`（人类可读格式）
4. **查看全局汇总** — `GET /api/comments/summary/all`

### API 端点
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/documents` | 列出所有可审阅文档 |
| GET | `/api/document?path=...` | 获取渲染后的文档 |
| GET | `/api/comments?path=...` | 获取文档的所有批注 |
| POST | `/api/comments?path=...` | 创建新批注 |
| PATCH | `/api/comments/{id}?path=...` | 更新批注 |
| DELETE | `/api/comments/{id}?path=...` | 删除批注 |
| GET | `/api/comments/summary/all` | 全局批注汇总 |
| GET | `/api/export?path=...` | 导出为 Markdown |
