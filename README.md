# 酒店管理系统前端

酒店管理系统前端管理后台，基于 React + TypeScript + Vite + Ant Design 构建。

## 技术栈

- **前端框架**: React 19
- **语言**: TypeScript
- **构建工具**: Vite 7
- **UI 组件库**: Ant Design 6
- **路由**: React Router DOM 7
- **HTTP 客户端**: Axios
- **拖拽排序**: @dnd-kit

## 项目结构

```
src/
├── api/           # API 接口定义
├── auth/          # 认证相关
├── components/    # 公共组件
├── pages/         # 页面组件
├── router/        # 路由配置
└── styles/        # 全局样式
```

## 开发环境要求

- Node.js >= 20
- npm >= 10

## 安装

```bash
# 使用 Node.js 20
nvm use 20

# 安装依赖
npm install
```

## 开发

```bash
# 启动开发服务器
npm run dev
```

访问地址: http://localhost:5173/yisu-hotel-admin

## 构建

```bash
# 构建生产版本
npm run build
```

构建产物将生成在 `dist` 目录下。

## 部署

### 1. 构建项目

```bash
npm run build
```

### 2. 配置 Web 服务器

构建完成后，将 `dist` 目录下的所有文件部署到 Web 服务器。

#### Nginx 配置示例

```nginx
server {
    listen 80;
    server_name your-domain.com;

    root /var/www/yisu-admin;
    index index.html;

    # 解决 React Router 路由问题
    location / {
        try_files $uri $uri/ /index.html;
    }

    # 静态资源缓存
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

### 3. 后端 API 配置

如果后端 API 不在同源下，需要修改 `src/api/http.ts` 中的 `baseURL` 配置。

## 功能模块

- **商户酒店管理**: 商户酒店信息编辑、Banner 图片管理、详情图片管理
- **房型管理**: 房型信息的增删改查
- **用户认证**: 登录认证

## 环境变量

项目使用 Vite 开发，如需自定义配置可创建 `.env` 文件：

```
VITE_API_BASE_URL=your-api-base-url
```

## 常见问题

### 1. 端口被占用

```bash
# 查看占用端口的进程
lsof -i :5173

# 或者使用其他端口
npm run dev -- --port 3000
```

### 2. Node 版本问题

```bash
# 使用 nvm 切换 Node 版本
nvm use 20

# 查看当前 Node 版本
node -v
```

## License

MIT
