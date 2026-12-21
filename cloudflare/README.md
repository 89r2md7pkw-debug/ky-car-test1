# KY 公務車照片與寄信設定

## 寄送驗證碼與通知

1. [檢查 Resend 寄信網域](https://resend.com/domains/d4b8a329-c40f-4356-b2b3-558b6189aa16)。由公司 DNS 管理員核准 `car.ky-post.com` 子網域寄信紀錄。保留主網域原有的收信設定。
2. 等待狀態顯示 Verified。在 [Resend API Keys](https://resend.com/api-keys) 建立限 `car.ky-post.com` 的 Sending access 金鑰。無須開啟開信及點擊追蹤。
3. 在 [Supabase Edge Function Secrets](https://supabase.com/dashboard/project/ixhdwijfaoyzluyyaczw/functions/secrets) 新增 `KY_RESEND_API_KEY` 和 `KY_RESEND_FROM`。前者填入金鑰，後者填入 `noreply@car.ky-post.com`。兩者設定完成後，新的寄信工作會優先使用 Resend。保留 Microsoft 365 連線以供照片存取及部分明確退件時備援。
4. 以自己的測試帳號申請一次忘記密碼，確認 Resend 郵件紀錄和信箱實收。收件服務接受郵件後仍可能被公司隔離。若需要回復原寄信方式，移除 `KY_RESEND_FROM` 即可。Supabase Auth 的請求速率限制仍適用。

## 照片轉存公司 OneDrive

1. 用最高管理員帳號登入[管理後台](https://89r2md7pkw-debug.github.io/ky-car-test1/admin.html?v=25)，展開「Cloudflare 照片設定」。取得並複製配對碼。一小時內重新取得會使用同一組。這是 Worker 專用密鑰，不能貼到聊天或 GitHub。
2. 點選「前往 Cloudflare 部署照片服務」，使用公司授權的帳號在 Cloudflare 建立 Worker。若要建立儲存庫副本，建議設為私人。只需授權此專案。把配對碼貼到 Secret 欄位 `KY_PHOTO_SECRET` 再部署。若未出現該欄位，在 Worker 的 Settings → Variables and Secrets 新增同名 Secret 後再部署。
3. 如果無法用按鈕部署，從 Cloudflare Workers 匯入 GitHub 的 `89r2md7pkw-debug/ky-car-test1`，名稱填 `ky-car-photos`，分支 `main`，Root directory 填 `cloudflare`，建置命令留空，部署命令 `npx wrangler deploy`。設定上述 Secret。
4. 將該 Worker 的 HTTPS workers.dev 網址貼回後台並按「驗證並啟用照片轉傳」。請確認網址確實由公司控制。驗證通過才會將連線設定存入 Supabase Vault。逾時請重新取得代碼並更新 Worker Secret。
5. 重新整理租車頁，用測試帳號和無個資的測試圖片核對 Worker 請求、OneDrive 檔案及後台讀取。上傳成功也可能經過原有備援路徑，請確認 Worker 有收到請求。
6. 需要恢復原路徑時按「停用 Cloudflare」，重新載入網頁即可。此操作不會刪除 Worker、OneDrive 檔案或租借紀錄。
