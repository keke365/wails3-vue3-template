//go:build !server

package binding

import (
	"context"
	"github.com/wailsapp/wails/v3/pkg/application"
)

// Export 导出所有用户数据到本地文件 (原生对话框演示)
func (b *UserBinding) Export(ctx context.Context) *Result {
	// 1. 调用 Wails 原生保存文件对话框
	dialog := application.Get().Dialog.SaveFile()
	dialog.SetOptions(&application.SaveFileDialogOptions{
		Title:    "导出用户数据",
		Filename: "users_export.json",
		Filters: []application.FileFilter{
			{
				DisplayName: "JSON Files (*.json)",
				Pattern:     "*.json",
			},
		},
	})

	path, err := dialog.PromptForSingleSelection()
	if err != nil {
		return Failure(err)
	}

	// 2. 检查用户是否取消了操作
	if path == "" {
		return Success(nil)
	}

	// 3. 将数据序列化并写入文件 (业务逻辑已下沉至 Service)
	return Failure(b.svc.ExportToJSON(ctx, path))
}
