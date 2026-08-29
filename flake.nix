{
    description = "A random seat allocation solution";

    inputs = {
        nixpkgs.url = "github:nixos/nixpkgs/nixos-26.05";
    };

    outputs = { nixpkgs, ... }: let
        system = "x86_64-linux";

        in {
        devShells."${system}".default = let
            pkgs = import nixpkgs { inherit  system;};
            in pkgs.mkShell {
                packages = with pkgs; [
                    superhtml
                    vscode-css-languageserver
                    typescript-language-server
                    nodejs
                ];

                shellHook = ''
                    exec zsh
                '';
            };
        };
}
