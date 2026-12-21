# KY 公務車照片與寄信設定

## 寄送驗證碼與通知

1. [檢查 Resend 寄信網域](https://resend.com/domains/d4b8a329-c40f-4356-b2b3-558b6189aa16)。由公司 DNS 管理員核准 `car.ky-post.com` 子網域寄信紀錄。保留主網域原有的收信設定。
2. 等待狀態顯示 Verified。在 [Resend API Keys](https://resend.com/api-keys) 建立限 `car.ky-post.com` 的 Sending access 金鑰。無須開啟開信及點擊追蹤。
3. 在 [Supabase Edge Function Secrets](https://supabase.com/dashboard/project/ixhdwijfaoyzluyyaczw/functions/secrets) 新增 `KY_RESEND_API_KEY` 和 `KY_RESEND_FROM`。前者填入金鑰，後者填入 `noreply@car.ky-post.com`。兩者設定完成後，新的寄信工作會優先使用 Resend。保留 Microsoft 365 連線以供照片存取及部分明確退件時備援。
4. 以自己的測試帳號申請一次忘記密碼，確認 Resend 郵件紀錄和信箱實收。收件服務接受郵件後仍可能被公司隔離。若需要回復原寄信方式，移除 `KY_RESEND_FROM` 即可。Supabase Auth 的請求速率限制仍適用。

## 照片轉存公司 OneDrive

1. 在 [Cloudflare Workers](https://dash.cloudflare.com/?to=/:account/workers-and-pages) 選擇建立 Worker，從 GitHub 匯入 `89r2md7pkw-debug/ky-car-test1`。若已有同名 Worker，先確認用途，避免覆蓋既有服務。
2. 設定名稱 `ky-car-photos`、分支 `main`、Root directory 填 `cloudflare`，建置命令留空，部署命令 `npx wrangler deploy`。限受信任的管理員可修改正式部署的程式碼。
3. 以密碼管理器產生一組獨立的 48 位隨機英數字。在 Worker 的 Settings → Variables and Secrets 新增 Secret，名稱為 `KY_PHOTO_SECRET`，填入該值並部署。勿使用寄信金鑰或公司密碼。
4. 在上述 Supabase Secrets 同樣設定 `KY_PHOTO_SECRET`，再新增 `KY_PHOTO_URL`，填入剛部署且由公司控制的完整 HTTPS workers.dev 網址，不含路徑或參數。不要將任何密鑰貼入聊天、GitHub、截圖或一般前端設定。
5. 重新整理[管理後台](https://89r2md7pkw-debug.github.io/ky-car-test1/admin.html?v=24)，從一次性設定重新查詢。顯示的路徑只代表設定已載入。以測試帳號傳一張無個資的測試圖片，確認 Worker 請求成功、OneDrive 內容正確、後台可讀回。若 Worker 失敗，前端會重試既有 Supabase 轉傳路徑，僅看上傳成功不足以判定 Cloudflare 已啟用。
6. 需要停用時移除 Supabase 的 `KY_PHOTO_URL`，重新載入網頁。不要刪除 OneDrive 檔案、資料庫紀錄或 Microsoft 365 授權。
