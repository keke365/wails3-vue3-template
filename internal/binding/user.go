package binding

import (
	"context"

	"myapp2/internal/domain"
	"myapp2/internal/service"
)

// UserBinding 专门暴露给前端的 JS/TS 调用入口
type UserBinding struct {
	svc *service.UserService
}

func NewUserBinding(svc *service.UserService) *UserBinding {
	return &UserBinding{svc: svc}
}

// GetProfile 查询单个用户
func (b *UserBinding) GetProfile(ctx context.Context, id int) *Result {
	if id <= 0 {
		return Success(nil)
	}
	user, err := b.svc.GetUserProfile(ctx, id)
	if err != nil {
		return Failure(err)
	}
	return Success(user)
}

// Register 新增用户
func (b *UserBinding) Register(ctx context.Context, req domain.UserRegisterRequest) *Result {
	user, err := b.svc.RegisterUser(ctx, req)
	if err != nil {
		return Failure(err)
	}
	return Success(user)
}

// Update 更新用户
func (b *UserBinding) Update(ctx context.Context, req domain.UserUpdateRequest) *Result {
	user, err := b.svc.UpdateUser(ctx, req)
	if err != nil {
		return Failure(err)
	}
	return Success(user)
}

// Delete 删除用户
func (b *UserBinding) Delete(ctx context.Context, id int) *Result {
	err := b.svc.DeleteUser(ctx, id)
	return Failure(err)
}

// List 分页查询用户列表
func (b *UserBinding) List(ctx context.Context, keyword string, page, pageSize int) *Result {
	res, err := b.svc.ListUsers(ctx, keyword, page, pageSize)
	if err != nil {
		return Failure(err)
	}
	return Success(res)
}

// GetModels 仅用于强制 Wails 在生成 Bindings 时包含这些模型定义
func (b *UserBinding) GetModels() (*domain.User, *domain.UserListResult) {
	return nil, nil
}
