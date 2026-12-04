package logger

import (
	"fmt"
	"myapp2/internal/storage"
	"os"

	"go.uber.org/zap"
	"go.uber.org/zap/zapcore"
	"gopkg.in/natefinch/lumberjack.v2"
)

// InitLogger 初始化全局的结构化日志组件 (Zap + Lumberjack)
// isDev 决定是往控制台输出带有颜色的可读日志，还是纯粹的 JSON 格式
// paths 由启动入口统一解析，不重新推导用户目录。
func InitLogger(isDev bool, paths storage.Paths) error {
	logFilePath := paths.LogFile
	f, err := os.OpenFile(logFilePath, os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0600)
	if err != nil {
		return fmt.Errorf("open log file %q: %w", logFilePath, err)
	}
	if err := f.Close(); err != nil {
		return err
	}

	// 2. 配置 Lumberjack 轮转日志
	lumberjackLogger := &lumberjack.Logger{
		Filename:   logFilePath,
		MaxSize:    50,   // 每个日志文件最大 50 MB
		MaxBackups: 10,   // 最多保留 10 个备份
		MaxAge:     30,   // 文件最多保留 30 天
		Compress:   true, // 是否压缩旧日志(gzip)
	}

	// 3. 配置输出介质和格式
	fileWriter := zapcore.AddSync(lumberjackLogger)
	consoleWriter := zapcore.AddSync(os.Stdout)

	var encoderConfig zapcore.EncoderConfig
	var core zapcore.Core

	if isDev {
		// 开发模式: 控制台彩色输出 + 文件记录
		encoderConfig = zap.NewDevelopmentEncoderConfig()
		encoderConfig.EncodeLevel = zapcore.CapitalColorLevelEncoder

		core = zapcore.NewTee(
			zapcore.NewCore(zapcore.NewConsoleEncoder(encoderConfig), consoleWriter, zap.DebugLevel),
			zapcore.NewCore(zapcore.NewJSONEncoder(zap.NewProductionEncoderConfig()), fileWriter, zap.DebugLevel),
		)
	} else {
		// 生产模式: 仅文件记录 JSON，限制日志级别为 Info 及以上以提高性能
		encoderConfig = zap.NewProductionEncoderConfig()
		core = zapcore.NewCore(zapcore.NewJSONEncoder(encoderConfig), fileWriter, zap.InfoLevel)
	}

	// 4. 生成 Logger 实例并替换全局
	// 添加 caller (触发日志的文件和行号) 与 stacktrace (若为 Error 强行打出堆栈)
	log := zap.New(core, zap.AddCaller(), zap.AddStacktrace(zap.ErrorLevel))

	// 替换由于调用 zap.L() 和 zap.S() 产生的全局单例实例
	zap.ReplaceGlobals(log)

	zap.S().Infof("日志系统初始化完毕, 存储路径: %s", logFilePath)
	return nil
}
