using System;
using System.Drawing;
using System.IO;
using System.Windows.Forms;
using System.Runtime.InteropServices;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

internal sealed class GameWindow : Form
{
    private readonly WebView2 view = new WebView2();
    [DllImport("user32.dll")] private static extern bool SetProcessDPIAware();
    [STAThread] private static void Main()
    {
        SetProcessDPIAware();
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new GameWindow());
    }
    public GameWindow()
    {
        Text = "Fattet L3bet";
        StartPosition = FormStartPosition.CenterScreen;
        var area = Screen.PrimaryScreen.WorkingArea;
        ClientSize = new Size(Math.Min(1180, area.Width - 30), Math.Min(780, area.Height - 60));
        MinimumSize = new Size(680, 540);
        BackColor = Color.FromArgb(244,245,247);
        view.Dock = DockStyle.Fill;
        Controls.Add(view);
        Shown += async (sender, args) => {
            try {
                CoreWebView2Environment.GetAvailableBrowserVersionString();
                string profile = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "FattetL3bet", "WebView2");
                var options = new CoreWebView2EnvironmentOptions("--force-renderer-accessibility");
                var environment = await CoreWebView2Environment.CreateAsync(null, profile, options);
                await view.EnsureCoreWebView2Async(environment);
                var core = view.CoreWebView2;
                core.Settings.AreDefaultContextMenusEnabled = false;
                core.Settings.AreDevToolsEnabled = false;
                core.Settings.IsStatusBarEnabled = false;
                core.Settings.IsZoomControlEnabled = false;
                core.Settings.AreBrowserAcceleratorKeysEnabled = false;
                core.Settings.AreHostObjectsAllowed = false;
                core.Settings.IsWebMessageEnabled = false;
                core.PermissionRequested += (s,e) => e.State = CoreWebView2PermissionState.Deny;
                core.NewWindowRequested += (s,e) => e.Handled = true;
                core.DownloadStarting += (s,e) => e.Cancel = true;
                core.NavigationStarting += (s,e) => {
                    Uri uri;
                    if (!Uri.TryCreate(e.Uri, UriKind.Absolute, out uri) || uri.Scheme != "https" || uri.Host != "fattet.example") e.Cancel = true;
                };
                core.SetVirtualHostNameToFolderMapping("fattet.example", Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"src"), CoreWebView2HostResourceAccessKind.DenyCors);
                core.Navigate("https://fattet.example/index.html");
            } catch (WebView2RuntimeNotFoundException) {
                ShowFailure("يلزم تثبيت Microsoft Edge WebView2 Runtime مرة واحدة.\nافتح ملف WebView2-Download المرفق، ثبّت المكوّن، ثم شغّل اللعبة مجددًا.\n\nMicrosoft Edge WebView2 Runtime is required. Use the included WebView2-Download link, install it, then reopen the game.");
            } catch (Exception ex) {
                ShowFailure("تعذر تشغيل اللعبة. فك ضغط المجلد كاملًا ثم أعد المحاولة.\n\n" + ex.Message);
            }
        };
    }
    private void ShowFailure(string text)
    {
        MessageBox.Show(this,text,"Fattet L3bet",MessageBoxButtons.OK,MessageBoxIcon.Information);
        Close();
    }
}
