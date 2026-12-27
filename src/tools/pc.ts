import type { Tool } from "./types";

function info(id: string, name: string, desc: string, action: string, kw: string): Tool {
  return { id: `pc-${id}`, name, cat: "PC", desc, kw, pc: action };
}

function open(id: string, name: string, desc: string, arg: string, kw: string): Tool {
  return { id: `pc-${id}`, name, cat: "PC", desc, kw, pc: "open", pcArg: arg };
}

export const pcTools: Tool[] = [
  // ----- read-only information -----
  info("sysinfo", "System information", "Show your PC name, Windows version, CPU, memory, uptime and local IP.", "sysinfo", "system information specs my pc computer summary"),
  info("hostname", "Computer name", "Show the name of this PC on the network.", "hostname", "computer name hostname pc name"),
  info("username", "Username", "Show your Windows user name.", "username", "username user account name"),
  info("os", "Windows version", "Show which Windows version and build you run.", "os", "windows version build os release"),
  info("cpu", "CPU information", "Show the name of your processor and its core count.", "cpu", "cpu processor cores speed chip"),
  info("ram", "Memory (RAM) usage", "Show total, free and used memory.", "ram", "ram memory usage free used"),
  info("uptime", "System uptime", "Show how long this PC has been on since the last restart.", "uptime", "uptime how long on restart boot time"),
  info("ip", "Local IP address", "Show this PC's address on your local network.", "ip", "ip address local network lan"),
  info("drives", "Drives and free space", "List your drives with total, free and used space.", "drives", "drives disk space free storage c d"),
  info("env", "Environment variables", "List all environment variables for your user.", "env", "environment variables path env"),
  info("hosts", "View hosts file", "Read the Windows hosts file. Lumen only reads it here.", "hosts", "hosts file dns 127.0.0.1 etc"),
  info("battery", "Battery status", "Show battery charge and power status.", "battery", "battery charge laptop power percent"),
  info("processes", "Top processes by memory", "List the 15 running processes that use the most memory.", "processes", "processes task manager memory running apps"),

  // ----- open folders -----
  open("temp", "Open Temp folder", "Open your Temp folder in File Explorer.", "temp", "temp folder temporary files"),
  open("downloads", "Open Downloads folder", "Open your Downloads folder.", "downloads", "downloads folder open"),
  open("desktop", "Open Desktop folder", "Open your Desktop folder.", "desktop", "desktop folder open"),
  open("documents", "Open Documents folder", "Open your Documents folder.", "documents", "documents folder open"),
  open("pictures", "Open Pictures folder", "Open your Pictures folder.", "pictures", "pictures folder photos open"),
  open("music", "Open Music folder", "Open your Music folder.", "music", "music folder songs open"),
  open("videos", "Open Videos folder", "Open your Videos folder.", "videos", "videos folder movies open"),
  open("appdata", "Open AppData folder", "Open your Local AppData folder.", "appdata", "appdata local folder hidden"),
  open("users", "Open Users folder", "Open the C:\\Users folder.", "users", "users folder c drive"),
  open("recycle", "Open Recycle Bin", "Open the Windows Recycle Bin.", "recycle", "recycle bin trash deleted files"),
  open("startup", "Open Startup folder", "Open your personal Startup folder.", "startup", "startup folder boot launch"),
  open("startupall", "Open All Users startup folder", "Open the Startup folder shared by all users.", "startupall", "startup folder all users common boot"),

  // ----- open Windows tools -----
  open("taskmgr", "Open Task Manager", "Open Windows Task Manager.", "taskmgr", "task manager processes cpu"),
  open("control", "Open Control Panel", "Open the classic Windows Control Panel.", "control", "control panel settings"),
  open("settings", "Open Windows Settings", "Open the Windows Settings app.", "settings", "settings windows 10 11"),
  open("devices", "Open Device Manager", "Open Device Manager to see hardware and drivers.", "devices", "device manager drivers hardware"),
  open("network", "Open Network Connections", "Open Network Connections to see adapters.", "network", "network connections adapters wifi ethernet ncpa"),
  open("disk", "Open Disk Management", "Open Disk Management to see and manage disks.", "disk", "disk management partitions volumes"),
  open("services", "Open Services", "Open the Windows Services list.", "services", "services background windows"),
  open("programs", "Open Installed Programs", "Open the list of installed programs.", "programs", "installed programs uninstall apps software"),
  open("power", "Open Power Options", "Open Power Options to change power plans.", "power", "power options plans battery"),
  open("display", "Open Display Settings", "Open display settings for resolution and scaling.", "display", "display resolution screen scaling monitor"),
  open("sound", "Open Sound Settings", "Open sound device settings.", "sound", "sound audio speakers microphone"),
  open("datetime", "Open Date and Time Settings", "Open the date, time and time zone settings.", "datetime", "date time timezone clock settings"),
];
