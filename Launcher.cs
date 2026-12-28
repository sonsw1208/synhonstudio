using System;
using System.IO;
using System.Reflection;
using System.Diagnostics;
using System.Windows.Forms;
[assembly: AssemblyTitle("Synhon Studio")]
[assembly: AssemblyProduct("Synhon Studio")]
class Synhon {
 [STAThread] static void Main(){
  string dir=AppDomain.CurrentDomain.BaseDirectory;
  try {
   string node=Path.Combine(dir,"runtime","node.exe");
   if(!File.Exists(node)) node=Path.GetFullPath(Path.Combine(dir,"..","Lumi Studio 3","runtime","node.exe"));
   if(!File.Exists(node)){MessageBox.Show("Cần thư mục \"Lumi Studio 3\" nằm cạnh, hoặc chạy \"Dong goi mang di.bat\" trước.","Synhon Studio");return;}
   var info=new ProcessStartInfo(node,"server.cjs");
   info.WorkingDirectory=dir;info.UseShellExecute=false;info.CreateNoWindow=true;Process.Start(info);
  }catch(Exception e){MessageBox.Show(e.Message,"Synhon Studio");}
 }
}
