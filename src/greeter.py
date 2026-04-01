from colorama import Fore, Style, init
import pyfiglet

init(autoreset=True)

BANNER = pyfiglet.figlet_format("ClaudeClap", font="slant")

DEFAULT_MESSAGE = "Hola Claude, vamos a empezar a trabajar"


def print_banner():
    print(Fore.CYAN + BANNER + Style.RESET_ALL)
    print(Fore.WHITE + "  El inicio de sesion definitivo para developers." + Style.RESET_ALL)
    print()


class Greeter:
    def __init__(self, message=DEFAULT_MESSAGE):
        self.message = message or DEFAULT_MESSAGE

    def greet(self):
        print()
        print(Fore.GREEN + "  *clap clap*" + Style.RESET_ALL)
        print()
        print(Fore.YELLOW + f"  >> {self.message}" + Style.RESET_ALL)
        print()
