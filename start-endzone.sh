#!/bin/bash
# Endzone Simulator TUI Launcher - Interactive menu for launching the application
# Supports: Web Browser, Desktop (Electron)
# Platforms: Linux, macOS, Windows (Git Bash, WSL, MSYS2, Cygwin)
# Features: Automatic port management, pre-flight checks, TUI interface

set -e

# ============================================================================
# CONFIGURATION & CONSTANTS
# ============================================================================
export $(grep -v '^#' .env 2>/dev/null | xargs || echo "")
APP_NAME="Endzone Simulator"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
HISTORY_FILE="${HOME}/.endzone_launcher_history"
MIN_TERM_WIDTH=70
MIN_TERM_HEIGHT=20
MENU_BOX_WIDTH=60
MENU_INNER_WIDTH=58
LOGO_WIDTH=48
INPUT_TIMEOUT=30
SELECTED_OPTION=1
MAX_OPTIONS=3

# Platform detection
IS_WINDOWS=false
IS_MACOS=false
if [[ "$OSTYPE" == "msys" || "$OSTYPE" == "cygwin" || "$OSTYPE" == "mingw"* ]]; then
    IS_WINDOWS=true
elif [[ "$OSTYPE" == "darwin"* ]]; then
    IS_MACOS=true
fi

# Port configuration
DEFAULT_WEB_PORT=5173
DEFAULT_SERVER_PORT=3001
PORT_SEARCH_MAX_ATTEMPTS=100
WEB_PORT=$DEFAULT_WEB_PORT
SERVER_PORT=$DEFAULT_SERVER_PORT

validate_port() {
    local port="$1"
    local port_name="${2:-port}"

    if ! [[ "$port" =~ ^[0-9]+$ ]]; then
        echo "${C_RED}Error:${RESET} $port_name must be a number, got '$port'"
        return 1
    fi

    if [ "$port" -lt 1 ] || [ "$port" -gt 65535 ]; then
        echo "${C_RED}Error:${RESET} $port_name must be between 1-65535, got '$port'"
        return 1
    fi

    if [ "$port" -lt 1024 ]; then
        echo "${C_YELLOW}Warning:${RESET} $port_name $port is in privileged range (requires root/admin)"
    fi

    return 0
}

# Hostname configuration
APP_HOST="${VITE_HOSTNAME:-localhost}"

# Extract VERSION from packages/frontend/package.json
if command -v node &> /dev/null; then
    VERSION="v$(node -p "require('$SCRIPT_DIR/packages/frontend/package.json').version" 2>/dev/null || echo "1.0.0")"
else
    VERSION=$(grep '"version"' "$SCRIPT_DIR/packages/frontend/package.json" 2>/dev/null | head -1 | sed 's/.*"version"[^"]*"\([^"]*\)".*/v\1/' || echo "v1.0.0")
fi

# ANSI Color codes (256-color palette)
ESC=$(printf '\033')
RESET="${ESC}[0m"
BOLD="${ESC}[1m"
DIM="${ESC}[2m"

C_PRI="${ESC}[38;5;196m"   # Primary red (football theme)
C_SEC="${ESC}[38;5;208m"   # Secondary orange
C_ACC="${ESC}[38;5;202m"   # Accent darker red
C_GREEN="${ESC}[38;5;118m" # Green
C_RED="${ESC}[38;5;196m"   # Red
C_YELLOW="${ESC}[38;5;226m" # Yellow
C_GRAY="${ESC}[38;5;240m"  # Dark gray
C_WHITE="${ESC}[38;5;255m" # White
C_MUTE="${ESC}[38;5;248m"  # Muted gray

# ============================================================================
# ARGUMENT PARSING
# ============================================================================

MODE=""
USE_COLORS=true
CHECK_DEPS=false
NO_HISTORY=false
PRODUCTION_MODE=false

show_help() {
    cat << 'EOF'
Endzone Simulator TUI Launcher - Interactive development environment starter

USAGE:
  start-endzone.sh [MODE] [OPTIONS]

MODES:
  web       Launch in web browser (localhost:5173)
  electron  Launch as desktop app (Electron)

OPTIONS:
  --help          Show this help message
  --version       Show version information
  --no-colors     Disable colored output
  --check-deps    Check dependencies before launching
  --no-history    Don't remember last choice
  --production    Run in production mode (builds first)

EXAMPLES:
  start-endzone.sh              # Interactive menu (development)
  start-endzone.sh --production # Interactive menu (production)
  start-endzone.sh web          # Launch web mode directly
  start-endzone.sh electron     # Launch desktop app directly
  start-endzone.sh --version    # Show version

KEYBOARD SHORTCUTS (in menu):
  Up/Down arrows   Navigate between options
  Enter            Select highlighted option
  1-3              Jump to and select mode
  Q                Exit

HISTORY:
  Your last selected mode is remembered in: ~/.endzone_launcher_history
  Use --no-history to disable this feature

PLATFORMS:
  Linux, macOS, Windows (Git Bash, WSL, MSYS2, Cygwin)

EOF
}

show_version() {
    echo "Endzone Simulator Launcher $VERSION"
    echo "Node.js: $(node -v 2>/dev/null || echo 'not installed')"
    echo "Bash: ${BASH_VERSION%.*}"
}

parse_args() {
    while [[ $# -gt 0 ]]; do
        case "$1" in
            --help)
                show_help
                exit 0
                ;;
            --version)
                show_version
                exit 0
                ;;
            --no-colors)
                USE_COLORS=false
                RESET=""
                C_PRI="" C_SEC="" C_ACC="" C_GREEN="" C_RED="" C_YELLOW="" C_GRAY="" C_WHITE="" C_MUTE=""
                ;;
            --check-deps)
                CHECK_DEPS=true
                ;;
            --no-history)
                NO_HISTORY=true
                ;;
            --production)
                PRODUCTION_MODE=true
                ;;
            web|electron)
                MODE="$1"
                ;;
            *)
                echo "Unknown option: $1" >&2
                echo "Use --help for usage information" >&2
                exit 1
                ;;
        esac
        shift
    done
}

# ============================================================================
# PRE-FLIGHT CHECKS
# ============================================================================

check_platform() {
    if [ "$IS_WINDOWS" = true ]; then
        if [ -z "$TERM" ]; then
            echo "${C_YELLOW}Warning:${RESET} Running on Windows without proper terminal."
            echo "For best experience, use Git Bash, WSL, or Windows Terminal."
        fi
    fi
}

check_required_commands() {
    local missing=()

    for cmd in node npm tput; do
        if ! command -v "$cmd" &> /dev/null; then
            missing+=("$cmd")
        fi
    done

    if [ ${#missing[@]} -gt 0 ]; then
        echo "${C_RED}Error:${RESET} Missing required commands: ${missing[*]}"
        echo ""
        echo "Please install:"
        for cmd in "${missing[@]}"; do
            case "$cmd" in
                node|npm) echo "  - Node.js (includes npm) from https://nodejs.org/" ;;
                tput) echo "  - ncurses package (usually pre-installed on Unix systems)" ;;
            esac
        done
        exit 1
    fi
}

check_running_electron() {
    local electron_pids=""

    if [ "$IS_WINDOWS" = true ]; then
        electron_pids=$(tasklist 2>/dev/null | grep -iE "electron|endzone|redzone" | awk '{print $2}' | tr '\n' ' ' || true)
    else
        electron_pids=$(pgrep -f "electron.*endzone|electron.*redzone|Endzone|Redzone" 2>/dev/null | tr '\n' ' ' || true)
    fi

    if [ -n "$electron_pids" ] && [ "$electron_pids" != " " ]; then
        get_term_size
        echo ""
        center_print "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" "$C_GRAY"
        center_print "Running Electron App Detected" "$C_YELLOW"
        center_print "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" "$C_GRAY"
        echo ""
        center_print "Electron process(es): $electron_pids" "$C_MUTE"
        echo ""
        center_print "What would you like to do?" "$C_WHITE"
        echo ""
        center_print "[K] Kill Electron and continue" "$C_GREEN"
        center_print "[I] Ignore and continue anyway" "$C_MUTE"
        center_print "[C] Cancel" "$C_RED"
        echo ""

        while true; do
            local choice_pad=$(( (TERM_COLS - 20) / 2 ))
            printf "%${choice_pad}s" ""
            read -r -p "Choice: " choice

            case "$choice" in
                [kK]|[kK][iI][lL][lL])
                    echo ""
                    center_print "Killing Electron processes..." "$C_YELLOW"
                    if [ "$IS_WINDOWS" = true ]; then
                        taskkill //F //IM "electron.exe" 2>/dev/null || true
                        taskkill //F //IM "Endzone.exe" 2>/dev/null || true
                        taskkill //F //IM "Redzone.exe" 2>/dev/null || true
                    else
                        pkill -f "electron.*endzone" 2>/dev/null || true
                        pkill -f "electron.*redzone" 2>/dev/null || true
                        pkill -f "Endzone" 2>/dev/null || true
                        pkill -f "Redzone" 2>/dev/null || true
                    fi
                    sleep 1
                    center_print "✓ Electron stopped" "$C_GREEN"
                    echo ""
                    return 0
                    ;;
                [iI]|[iI][gG][nN][oO][rR][eE])
                    echo ""
                    center_print "Continuing without stopping Electron..." "$C_MUTE"
                    echo ""
                    return 0
                    ;;
                [cC]|[cC][aA][nN][cC][eE][lL])
                    echo ""
                    center_print "Cancelled." "$C_MUTE"
                    echo ""
                    exit 0
                    ;;
                *)
                    center_print "Invalid choice. Please enter K, I, or C." "$C_RED"
                    ;;
            esac
        done
    fi

    return 0
}

check_dependencies() {
    if [ "$CHECK_DEPS" = false ]; then
        return 0
    fi

    echo "${C_MUTE}Checking project dependencies...${RESET}"

    if [ ! -d "node_modules" ]; then
        echo "${C_YELLOW}⚠${RESET}  node_modules not found. Run 'npm install' before launching."
        return 1
    fi

    if [ ! -f "package-lock.json" ]; then
        echo "${C_YELLOW}⚠${RESET}  package-lock.json not found."
    fi

    return 0
}

# ============================================================================
# PORT MANAGEMENT (Cross-platform)
# ============================================================================

get_pids_on_port() {
    local port=$1

    if [ "$IS_WINDOWS" = true ]; then
        netstat -ano 2>/dev/null | grep ":$port " | grep "LISTENING" | awk '{print $5}' | sort -u | tr '\n' ' ' || true
    else
        lsof -ti:"$port" 2>/dev/null || true
    fi
}

is_port_in_use() {
    local port=$1
    local pids
    pids=$(get_pids_on_port "$port")
    [ -n "$pids" ] && [ "$pids" != " " ]
}

find_next_available_port() {
    local start_port=$1
    local port=$start_port

    for ((i=0; i<PORT_SEARCH_MAX_ATTEMPTS; i++)); do
        if ! is_port_in_use "$port"; then
            echo "$port"
            return 0
        fi
        port=$((port + 1))
    done

    return 1
}

kill_port() {
    local port=$1
    local pids
    pids=$(get_pids_on_port "$port")

    if [ -z "$pids" ] || [ "$pids" = " " ]; then
        echo "${C_GREEN}✓${RESET} Port $port is available"
        return 0
    fi

    echo "${C_YELLOW}Killing process(es) on port $port: $pids${RESET}"

    if [ "$IS_WINDOWS" = true ]; then
        for pid in $pids; do
            taskkill //F //PID "$pid" 2>/dev/null || true
        done
    else
        echo "$pids" | xargs kill -9 2>/dev/null || true
    fi

    local i=0
    while [ $i -lt 10 ]; do
        sleep 0.5 2>/dev/null || sleep 1
        if ! is_port_in_use "$port"; then
            echo "${C_GREEN}✓${RESET} Port $port is now free"
            return 0
        fi
        i=$((i + 1))
    done

    echo "${C_RED}Warning:${RESET} Port $port may still be in use"
    return 1
}

check_ports() {
    local web_in_use=false
    local server_in_use=false

    if is_port_in_use "$DEFAULT_WEB_PORT"; then
        web_in_use=true
    fi
    if is_port_in_use "$DEFAULT_SERVER_PORT"; then
        server_in_use=true
    fi

    if [ "$web_in_use" = true ] || [ "$server_in_use" = true ]; then
        echo ""
        if [ "$web_in_use" = true ]; then
            local pids
            pids=$(get_pids_on_port "$DEFAULT_WEB_PORT" | xargs)
            echo "${C_YELLOW}Port $DEFAULT_WEB_PORT in use (PID: $pids), finding alternative...${RESET}"
            local max_port=$((DEFAULT_WEB_PORT + PORT_SEARCH_MAX_ATTEMPTS - 1))
            if ! WEB_PORT=$(find_next_available_port "$DEFAULT_WEB_PORT"); then
                echo "${C_RED}Error: No free web port in range ${DEFAULT_WEB_PORT}-${max_port}${RESET}"
                exit 1
            fi
        fi
        if [ "$server_in_use" = true ]; then
            local pids
            pids=$(get_pids_on_port "$DEFAULT_SERVER_PORT" | xargs)
            echo "${C_YELLOW}Port $DEFAULT_SERVER_PORT in use (PID: $pids), finding alternative...${RESET}"
            local max_port=$((DEFAULT_SERVER_PORT + PORT_SEARCH_MAX_ATTEMPTS - 1))
            if ! SERVER_PORT=$(find_next_available_port "$DEFAULT_SERVER_PORT"); then
                echo "${C_RED}Error: No free server port in range ${DEFAULT_SERVER_PORT}-${max_port}${RESET}"
                exit 1
            fi
        fi

        if [ "$WEB_PORT" -eq "$SERVER_PORT" ]; then
            local conflict_start=$((SERVER_PORT + 1))
            local max_port=$((conflict_start + PORT_SEARCH_MAX_ATTEMPTS - 1))
            if ! SERVER_PORT=$(find_next_available_port "$conflict_start"); then
                echo "${C_RED}Error: No free server port in range ${conflict_start}-${max_port}${RESET}"
                exit 1
            fi
        fi

        echo ""
        echo "${C_GREEN}✓ Auto-selected available ports: Web=$WEB_PORT, Server=$SERVER_PORT${RESET}"
    else
        echo "${C_GREEN}✓${RESET} Port $DEFAULT_WEB_PORT is available"
        echo "${C_GREEN}✓${RESET} Port $DEFAULT_SERVER_PORT is available"
    fi
}

validate_terminal_size() {
    if [ "$USE_COLORS" = false ]; then
        return 0
    fi

    local term_width term_height
    term_width=$(tput cols 2>/dev/null || echo 80)
    term_height=$(tput lines 2>/dev/null || echo 24)

    if [ "$term_width" -lt "$MIN_TERM_WIDTH" ] || [ "$term_height" -lt "$MIN_TERM_HEIGHT" ]; then
        echo "${C_YELLOW}⚠${RESET}  Terminal size ${term_width}x${term_height} is smaller than recommended ${MIN_TERM_WIDTH}x${MIN_TERM_HEIGHT}"
        echo "    Some elements may not display correctly."
        echo ""
        return 0
    fi
}

# ============================================================================
# CURSOR & CLEANUP
# ============================================================================

hide_cursor() {
    [ "$USE_COLORS" = true ] && printf "${ESC}[?25l"
}

show_cursor() {
    [ "$USE_COLORS" = true ] && printf "${ESC}[?25h"
}

cleanup() {
    show_cursor
    stty echo icanon 2>/dev/null || true
    if [ -n "${SERVER_PID:-}" ]; then
        kill $SERVER_PID 2>/dev/null || true
    fi
    printf "${RESET}\n"
}

trap cleanup EXIT INT TERM

# ============================================================================
# TERMINAL SIZE & UI UTILITIES
# ============================================================================

get_term_size() {
    TERM_COLS=$(tput cols 2>/dev/null || echo 80)
    TERM_LINES=$(tput lines 2>/dev/null || echo 24)
}

center_text() {
    local text="$1"
    local len=${#text}
    local pad=$(( (TERM_COLS - len) / 2 ))
    printf "%${pad}s%s\n" "" "$text"
}

draw_line() {
    local char="${1:-─}"
    local color="${2:-$C_GRAY}"
    local width="${3:-58}"
    printf "${color}"
    for ((i=0; i<width; i++)); do printf "%s" "$char"; done
    printf "${RESET}"
}

# ============================================================================
# UI DISPLAY FUNCTIONS
# ============================================================================

show_header() {
    clear
    get_term_size

    local top_pad=$(( TERM_LINES / 6 ))
    for ((i=0; i<top_pad; i++)); do echo ""; done

    local l1="  ██████╗ ██╗   ██╗ █████╗ ██╗     ██╗   ██╗███████╗"
    local l2="  ██╔══██╗╚██╗ ██╔╝██╔══██╗██║     ██║   ██║██╔════╝"
    local l3="  ██████╔╝ ╚████╔╝ ███████║██║     ██║   ██║█████╗  "
    local l4="  ██╔═══╝   ╚██╔╝  ██╔══██║██║     ██║   ██║██╔══╝  "
    local l5="  ██║        ██║   ██║  ██║███████╗╚██████╔╝███████╗"
    local l6="  ╚═╝        ╚═╝   ╚═╝  ╚═╝╚══════╝ ╚═════╝ ╚══════╝"

    local pad_left=$(( (TERM_COLS - LOGO_WIDTH) / 2 ))
    local pad=$(printf "%${pad_left}s" "")

    echo -e "${pad}${C_PRI}${l1}${RESET}"
    echo -e "${pad}${C_SEC}${l2}${RESET}"
    echo -e "${pad}${C_ACC}${l3}${RESET}"
    echo -e "${pad}${C_PRI}${l4}${RESET}"
    echo -e "${pad}${C_SEC}${l5}${RESET}"
    echo -e "${pad}${C_ACC}${l6}${RESET}"

    echo ""
    local mode_indicator=""
    if [ "$PRODUCTION_MODE" = true ]; then
        mode_indicator="${C_GREEN}[PRODUCTION]${RESET}"
    else
        mode_indicator="${C_YELLOW}[DEVELOPMENT]${RESET}"
    fi
    local sub_display_len=60
    local sub_pad=$(( (TERM_COLS - sub_display_len) / 2 ))
    printf "%${sub_pad}s" ""
    echo -e "${C_MUTE}NFL Football Manager Simulation${RESET}  ${C_GRAY}│${RESET}  ${C_GREEN}${VERSION}${RESET}  ${mode_indicator}"

    echo ""
    echo ""
}

show_menu() {
    local pad_left=$(( (TERM_COLS - MENU_BOX_WIDTH) / 2 ))
    local pad=$(printf "%${pad_left}s" "")
    local border="${C_GRAY}│${RESET}"

    printf "%s${C_GRAY}╭" "$pad"
    draw_line "─" "$C_GRAY" "$MENU_INNER_WIDTH"
    printf "╮${RESET}\n"

    local sel1="" sel2="" sel3=""
    local txt1="${C_MUTE}" txt2="${C_MUTE}" txt3="${C_MUTE}"

    case $SELECTED_OPTION in
        1) sel1="${C_ACC}▸${RESET} ${C_PRI}"; txt1="${C_WHITE}" ;;
        2) sel2="${C_ACC}▸${RESET} ${C_PRI}"; txt2="${C_WHITE}" ;;
        3) sel3="${C_ACC}▸${RESET} ${C_PRI}"; txt3="${C_WHITE}" ;;
    esac

    [[ -z "$sel1" ]] && sel1="  ${C_MUTE}"
    [[ -z "$sel2" ]] && sel2="  ${C_MUTE}"
    [[ -z "$sel3" ]] && sel3="  ${C_MUTE}"

    printf "%s${border}${sel1}[1]${RESET} 🌐  ${txt1}Web App${RESET}           ${C_MUTE}Browser at localhost:$WEB_PORT${RESET}   ${border}\n" "$pad"
    printf "%s${border}${sel2}[2]${RESET} 🖥   ${txt2}Desktop App${RESET}       ${C_MUTE}Electron (embedded backend)${RESET}   ${border}\n" "$pad"
    printf "%s${border}${sel3}[3]${RESET} 📦  ${txt3}Production Build${RESET}   ${C_MUTE}Package for distribution${RESET}       ${border}\n" "$pad"

    printf "%s${C_GRAY}├" "$pad"
    draw_line "─" "$C_GRAY" "$MENU_INNER_WIDTH"
    printf "┤${RESET}\n"

    printf "%s${border}    ${C_RED}[Q]${RESET} ⏻   ${C_MUTE}Exit${RESET}                                          ${border}\n" "$pad"

    printf "%s${C_GRAY}╰" "$pad"
    draw_line "─" "$C_GRAY" "$MENU_INNER_WIDTH"
    printf "╯${RESET}\n"

    echo ""
    local footer_text="[↑↓] Navigate  [Enter] Select  [1-3] Quick Select  [Q] Exit"
    local f_pad=$(( (TERM_COLS - ${#footer_text}) / 2 ))
    printf "%${f_pad}s" ""
    echo -e "${DIM}${footer_text}${RESET}"

    if [ -f "$HISTORY_FILE" ]; then
        local last_mode
        last_mode=$(cat "$HISTORY_FILE" 2>/dev/null || echo "")
        if [ -n "$last_mode" ]; then
            local hint_text="(Last: $last_mode)"
            local h_pad=$(( (TERM_COLS - ${#hint_text}) / 2 ))
            printf "%${h_pad}s" ""
            echo -e "${DIM}${hint_text}${RESET}"
        fi
    fi
}

# ============================================================================
# SPINNER & INITIALIZATION
# ============================================================================

spinner() {
    local text="$1"
    local -a frames=('⠋' '⠙' '⠹' '⠸' '⠼' '⠴' '⠦' '⠧' '⠇' '⠏')
    local i=0
    local count=0
    local max_frames=20

    [ -z "$TERM_COLS" ] && TERM_COLS=80

    while [ $count -lt $max_frames ]; do
        local len=${#text}
        local pad_left=$(( (TERM_COLS - len - 4) / 2 ))
        [ $pad_left -lt 0 ] && pad_left=0
        printf "\r%${pad_left}s${C_PRI}${frames[$i]}${RESET} ${C_WHITE}%s${RESET}" "" "$text"
        i=$(( (i + 1) % ${#frames[@]} ))
        count=$((count + 1))
        sleep 0.1 2>/dev/null || sleep 1
    done

    local len=${#text}
    local pad_left=$(( (TERM_COLS - len - 4) / 2 ))
    [ $pad_left -lt 0 ] && pad_left=0
    printf "\r%${pad_left}s${C_GREEN}✓${RESET} ${C_WHITE}%s${RESET}   \n" "" "$text"
}

center_print() {
    local text="$1"
    local color="${2:-}"
    local len=${#text}
    local pad=$(( (TERM_COLS - len) / 2 ))
    [ $pad -lt 0 ] && pad=0
    printf "%${pad}s${color}%s${RESET}\n" "" "$text"
}

launch_sequence() {
    local mode_name="$1"

    get_term_size

    echo ""

    if [[ "$MODE" == "web" || "$MODE" == "electron" ]]; then
        center_print "Checking ports ${DEFAULT_WEB_PORT} and ${DEFAULT_SERVER_PORT}..." "$C_MUTE"
        check_ports
        echo ""
    fi

    spinner "Initializing environment..."
    spinner "Starting $mode_name..."

    echo ""
    local msg="Endzone Simulator is ready!"
    local pad=$(( (TERM_COLS - ${#msg}) / 2 ))
    printf "%${pad}s${C_GREEN}${BOLD}%s${RESET}\n" "" "$msg"

    case "$MODE" in
        web)
            local url="http://${APP_HOST}:$WEB_PORT"
            local upad=$(( (TERM_COLS - ${#url} - 10) / 2 ))
            echo ""
            printf "%${upad}s${DIM}Opening ${C_SEC}%s${RESET}\n" "" "$url"
            ;;
    esac
    echo ""
}

# ============================================================================
# HISTORY MANAGEMENT
# ============================================================================

save_mode_to_history() {
    if [ "$NO_HISTORY" = false ]; then
        echo "$1" > "$HISTORY_FILE"
    fi
}

get_last_mode_from_history() {
    if [ -f "$HISTORY_FILE" ] && [ "$NO_HISTORY" = false ]; then
        cat "$HISTORY_FILE"
    fi
}

# ============================================================================
# PRODUCTION BUILD
# ============================================================================

build_for_production() {
    echo ""
    center_print "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" "$C_GRAY"
    center_print "Building for Production" "$C_PRI"
    center_print "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" "$C_GRAY"
    echo ""

    center_print "Building shared packages..." "$C_YELLOW"
    if ! npm run build:packages; then
        center_print "✗ Failed to build packages" "$C_RED"
        exit 1
    fi
    center_print "✓ Packages built" "$C_GREEN"
    echo ""

    center_print "Building backend..." "$C_YELLOW"
    if ! npm run build --workspace=@endzone/backend; then
        center_print "✗ Failed to build backend" "$C_RED"
        exit 1
    fi
    center_print "✓ Backend built" "$C_GREEN"
    echo ""

    center_print "Building frontend..." "$C_YELLOW"
    if ! npm run build --workspace=@endzone/frontend; then
        center_print "✗ Failed to build frontend" "$C_RED"
        exit 1
    fi
    center_print "✓ Frontend built" "$C_GREEN"
    echo ""

    center_print "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" "$C_GRAY"
    center_print "Build Complete" "$C_GREEN"
    center_print "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" "$C_GRAY"
    echo ""
}

apply_production_env() {
    if [ "$PRODUCTION_MODE" = true ]; then
        export NODE_ENV="production"
    fi
}

# ============================================================================
# MAIN EXECUTION
# ============================================================================

parse_args "$@"

apply_production_env

check_platform
check_required_commands
validate_terminal_size

if [ "$CHECK_DEPS" = true ]; then
    check_dependencies || true
fi

hide_cursor
stty -echo -icanon 2>/dev/null || true

read_key() {
    local key
    local escape_seq=""

    if [ -n "$ZSH_VERSION" ]; then
        read -k 1 -s -t "$INPUT_TIMEOUT" key 2>/dev/null || key=""
    else
        IFS= read -n 1 -s -t "$INPUT_TIMEOUT" -r key 2>/dev/null || key=""
    fi

    if [[ "$key" == $'\x1b' ]]; then
        IFS= read -n 1 -s -r escape_seq 2>/dev/null || escape_seq=""
        if [[ "$escape_seq" == "[" ]] || [[ "$escape_seq" == "O" ]]; then
            IFS= read -n 1 -s -r escape_seq 2>/dev/null || escape_seq=""
            case "$escape_seq" in
                A) echo "UP"; return ;;
                B) echo "DOWN"; return ;;
                C) echo "RIGHT"; return ;;
                D) echo "LEFT"; return ;;
            esac
        fi
        echo "ESC"
        return
    fi

    echo "$key"
}

if [ -z "$MODE" ]; then
    while true; do
        show_header
        show_menu

        key=$(read_key)

        case $key in
            UP)
                SELECTED_OPTION=$((SELECTED_OPTION - 1))
                [ $SELECTED_OPTION -lt 1 ] && SELECTED_OPTION=$MAX_OPTIONS
                ;;
            DOWN)
                SELECTED_OPTION=$((SELECTED_OPTION + 1))
                [ $SELECTED_OPTION -gt $MAX_OPTIONS ] && SELECTED_OPTION=1
                ;;
            1) SELECTED_OPTION=1; MODE="web"; break ;;
            2) SELECTED_OPTION=2; MODE="electron"; break ;;
            3) SELECTED_OPTION=3; MODE="build"; break ;;
            ""|$'\n'|$'\r')
                case $SELECTED_OPTION in
                    1) MODE="web" ;;
                    2) MODE="electron" ;;
                    3) MODE="build" ;;
                esac
                break
                ;;
            q|Q)
                echo ""
                echo ""
                center_text "${C_MUTE}Goodbye! See you soon.${RESET}"
                echo ""
                exit 0
                ;;
        esac
    done
fi

case $MODE in
    web) MODE_NAME="Web Browser" ;;
    electron) MODE_NAME="Desktop App" ;;
    build) MODE_NAME="Production Build" ;;
    *)
        echo "${C_RED}Error:${RESET} Invalid mode '$MODE'"
        echo "Valid modes: web, electron, build"
        exit 1
        ;;
esac

check_running_electron

save_mode_to_history "$MODE"

launch_sequence "$MODE_NAME"

show_cursor
stty echo icanon 2>/dev/null || true

if [ "$PRODUCTION_MODE" = true ] || [ "$MODE" = "build" ]; then
    build_for_production
fi

case $MODE in
    web)
        export $(grep -v '^#' .env 2>/dev/null | xargs || echo "")
        export PORT="$SERVER_PORT"
        export VITE_SERVER_URL="http://${APP_HOST}:$SERVER_PORT"
        export DATA_DIR="$SCRIPT_DIR/data"
        CORS_ORIGINS="http://localhost:$WEB_PORT,http://127.0.0.1:$WEB_PORT"
        if [[ "$APP_HOST" != "localhost" && "$APP_HOST" != "127.0.0.1" ]]; then
            CORS_ORIGINS="${CORS_ORIGINS},http://${APP_HOST}:$WEB_PORT"
        fi
        export CORS_ORIGIN="$CORS_ORIGINS"
        export VITE_APP_MODE="1"

        if [ "$PRODUCTION_MODE" = true ]; then
            echo ""
            center_print "Starting backend server on port $SERVER_PORT..." "$C_YELLOW"
            npm run start --workspace=@endzone/backend &
            SERVER_PID=$!

            echo ""
            center_print "Waiting for server to be ready..." "$C_YELLOW"
            max_retries=30
            server_ready=false
            for ((i=0; i<max_retries; i++)); do
                if curl -s "http://localhost:$SERVER_PORT/api/health" > /dev/null 2>&1; then
                    server_ready=true
                    break
                fi
                sleep 1
            done

            if [ "$server_ready" = false ]; then
                center_print "✗ Server failed to start" "$C_RED"
                kill $SERVER_PID 2>/dev/null || true
                exit 1
            fi
            center_print "✓ Server is ready!" "$C_GREEN"
            echo ""

            center_print "Starting UI preview on port $WEB_PORT..." "$C_YELLOW"
            npm run preview --workspace=@endzone/frontend -- --port "$WEB_PORT"

            kill $SERVER_PID 2>/dev/null || true
        else
            echo ""
            center_print "Building shared packages..." "$C_YELLOW"
            npm run build:packages
            center_print "✓ Packages built" "$C_GREEN"
            echo ""

            center_print "Starting backend server on port $SERVER_PORT..." "$C_YELLOW"
            npm run _dev:backend &
            SERVER_PID=$!

            center_print "Waiting for server to be ready..." "$C_YELLOW"
            max_retries=30
            server_ready=false
            for ((i=0; i<max_retries; i++)); do
                if curl -s "http://localhost:$SERVER_PORT/api/health" > /dev/null 2>&1; then
                    server_ready=true
                    break
                fi
                sleep 1
                printf "."
            done
            echo ""

            if [ "$server_ready" = false ]; then
                center_print "✗ Server failed to start" "$C_RED"
                kill $SERVER_PID 2>/dev/null || true
                exit 1
            fi
            center_print "✓ Server is ready!" "$C_GREEN"
            echo ""

            center_print "The application will be available at: http://${APP_HOST}:$WEB_PORT" "$C_GREEN"
            echo ""

            export VITE_APP_MODE="1"
            npm run _dev:frontend
        fi
        ;;
    electron)
        export PORT="$SERVER_PORT"
        export VITE_SERVER_URL="http://localhost:$SERVER_PORT"
        export CORS_ORIGIN="http://localhost:$WEB_PORT,http://127.0.0.1:$WEB_PORT"
        export VITE_APP_MODE="2"

        if [ "$PRODUCTION_MODE" = true ]; then
            center_print "Note: For production Electron, use the packaged app" "$C_YELLOW"
            center_print "Running with production-built packages..." "$C_MUTE"
            echo ""
        fi

        center_print "Launching Desktop Application..." "$C_YELLOW"
        center_print "(Electron will start its own backend server)" "$C_MUTE"
        echo ""
        npm run electron:dev --workspace=@endzone/frontend
        ;;
    build)
        center_print "Production build complete!" "$C_GREEN"
        echo ""
        center_print "To run the production build:" "$C_MUTE"
        echo ""
        center_print "  npm run electron:start --workspace=@endzone/frontend" "$C_PRI"
        echo ""
        ;;
esac
