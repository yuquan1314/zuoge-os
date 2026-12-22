using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace ZuogeOSDesktop
{
    internal static class NativeMethods
    {
        public const int DWMWA_USE_IMMERSIVE_DARK_MODE = 20;
        public const int SW_RESTORE = 9;
        public static readonly IntPtr DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2 = new IntPtr(-4);

        [DllImport("shell32.dll", CharSet = CharSet.Unicode)]
        public static extern int SetCurrentProcessExplicitAppUserModelID(string appId);

        [DllImport("dwmapi.dll")]
        public static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int attrValue, int attrSize);

        [DllImport("user32.dll")]
        public static extern bool SetProcessDpiAwarenessContext(IntPtr dpiContext);

        [DllImport("user32.dll")]
        public static extern bool SetProcessDPIAware();

        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        public static extern IntPtr FindWindow(string lpClassName, string lpWindowName);

        [DllImport("user32.dll")]
        public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);

        [DllImport("user32.dll")]
        public static extern bool SetForegroundWindow(IntPtr hWnd);

        [DllImport("user32.dll")]
        public static extern bool IsIconic(IntPtr hWnd);
    }

    internal sealed class MainForm : Form
    {
        private const string AppUrl = "https://yuquan1314.github.io/zuoge-os/";
        private const string WindowTitle = "佐哥 OS";

        private readonly WebView2 _webView;
        private readonly string _dataDir;
        private readonly string _boundsFile;

        public MainForm()
        {
            Text = WindowTitle;
            BackColor = Color.Black;
            MinimumSize = new Size(420, 640);
            StartPosition = FormStartPosition.CenterScreen;
            Size = new Size(1280, 820);

            try
            {
                Icon appIcon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
                if (appIcon != null) Icon = appIcon;
            }
            catch
            {
                // 忽略图标提取异常
            }

            string localAppData = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            string baseDir = Path.Combine(localAppData, "ZuogeOS");
            _dataDir = Path.Combine(baseDir, "WebView2Data");
            _boundsFile = Path.Combine(baseDir, "window.txt");
            Directory.CreateDirectory(_dataDir);

            RestoreWindowBounds();

            _webView = new WebView2
            {
                Dock = DockStyle.Fill,
                DefaultBackgroundColor = Color.Black
            };
            Controls.Add(_webView);

            HandleCreated += (s, e) => EnableDarkTitleBar();
            Load += async (s, e) => await InitWebViewAsync();
            FormClosing += (s, e) => SaveWindowBounds();
        }

        private void EnableDarkTitleBar()
        {
            try
            {
                int enabled = 1;
                NativeMethods.DwmSetWindowAttribute(Handle, NativeMethods.DWMWA_USE_IMMERSIVE_DARK_MODE, ref enabled, sizeof(int));
            }
            catch
            {
                // 旧版 Windows 静默忽略
            }
        }

        private async Task InitWebViewAsync()
        {
            try
            {
                var env = await CoreWebView2Environment.CreateAsync(null, _dataDir);
                await _webView.EnsureCoreWebView2Async(env);

                var settings = _webView.CoreWebView2.Settings;
                settings.AreDefaultContextMenusEnabled = true;
                settings.AreDevToolsEnabled = true;
                settings.IsStatusBarEnabled = false;
                settings.IsZoomControlEnabled = true;

                _webView.CoreWebView2.NewWindowRequested += (s, args) =>
                {
                    if (!string.IsNullOrEmpty(args.Uri))
                    {
                        if (args.Uri.StartsWith(AppUrl, StringComparison.OrdinalIgnoreCase))
                        {
                            args.Handled = true;
                            _webView.CoreWebView2.Navigate(args.Uri);
                        }
                        else
                        {
                            args.Handled = true;
                            try
                            {
                                Process.Start(new ProcessStartInfo(args.Uri) { UseShellExecute = true });
                            }
                            catch
                            {
                                // 忽略外部链接打开异常
                            }
                        }
                    }
                };

                _webView.CoreWebView2.NavigationStarting += (s, args) =>
                {
                    if (!string.IsNullOrEmpty(args.Uri) &&
                        args.Uri.StartsWith("http", StringComparison.OrdinalIgnoreCase) &&
                        !args.Uri.StartsWith("https://yuquan1314.github.io/zuoge-os", StringComparison.OrdinalIgnoreCase))
                    {
                        args.Cancel = true;
                        try
                        {
                            Process.Start(new ProcessStartInfo(args.Uri) { UseShellExecute = true });
                        }
                        catch
                        {
                            // 忽略外部链接打开异常
                        }
                    }
                };

                _webView.Source = new Uri(AppUrl);
            }
            catch (Exception ex)
            {
                MessageBox.Show(
                    "无法初始化 Edge WebView2 运行时：\n" + ex.Message + "\n\n请确认系统已安装 Microsoft Edge WebView2 Runtime。",
                    WindowTitle,
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error);
            }
        }

        private void RestoreWindowBounds()
        {
            try
            {
                if (!File.Exists(_boundsFile)) return;
                string[] parts = File.ReadAllText(_boundsFile).Trim().Split(',');
                if (parts.Length < 5) return;
                int x = int.Parse(parts[0]);
                int y = int.Parse(parts[1]);
                int w = Math.Max(420, int.Parse(parts[2]));
                int h = Math.Max(640, int.Parse(parts[3]));
                bool maximized = parts[4] == "1";

                var rect = new Rectangle(x, y, w, h);
                bool onScreen = false;
                foreach (var screen in Screen.AllScreens)
                {
                    if (screen.WorkingArea.IntersectsWith(rect))
                    {
                        onScreen = true;
                        break;
                    }
                }
                if (onScreen)
                {
                    StartPosition = FormStartPosition.Manual;
                    Bounds = rect;
                }
                if (maximized) WindowState = FormWindowState.Maximized;
            }
            catch
            {
                // 忽略损坏的窗口尺寸记录
            }
        }

        private void SaveWindowBounds()
        {
            try
            {
                Rectangle r = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
                string line = string.Format("{0},{1},{2},{3},{4}",
                    r.X, r.Y, r.Width, r.Height, WindowState == FormWindowState.Maximized ? "1" : "0");
                File.WriteAllText(_boundsFile, line);
            }
            catch
            {
                // 忽略保存异常
            }
        }
    }

    internal static class Program
    {
        private const string AppId = "Yuquan.ZuogeOS.Desktop";
        private const string MutexName = "Local\\ZuogeOS_Desktop_SingleInstance_V1";

        [STAThread]
        private static void Main()
        {
            try { NativeMethods.SetCurrentProcessExplicitAppUserModelID(AppId); } catch { }
            try
            {
                if (!NativeMethods.SetProcessDpiAwarenessContext(NativeMethods.DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2))
                {
                    NativeMethods.SetProcessDPIAware();
                }
            }
            catch
            {
                try { NativeMethods.SetProcessDPIAware(); } catch { }
            }

            bool createdNew;
            using (var mutex = new Mutex(true, MutexName, out createdNew))
            {
                if (!createdNew)
                {
                    IntPtr existing = NativeMethods.FindWindow(null, "佐哥 OS");
                    if (existing != IntPtr.Zero)
                    {
                        if (NativeMethods.IsIconic(existing)) NativeMethods.ShowWindow(existing, NativeMethods.SW_RESTORE);
                        NativeMethods.SetForegroundWindow(existing);
                    }
                    return;
                }

                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                Application.Run(new MainForm());
            }
        }
    }
}
