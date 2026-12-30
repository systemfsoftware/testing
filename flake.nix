{
  description = "Testing libraries for the systemfsoftware organization: Vitest runner and config, schema and spec harnesses, simulation and trace packages.";

  inputs = {
    core.url = "github:systemfsoftware/systemfsoftware/4192be976a4921882a212ae42a2301a07582f6fd";
    nixpkgs.follows = "core/nixpkgs";
    pnpm-release-management.follows = "core/pnpm-release-management";
    dprint.follows = "core/dprint-fork";
    gritlint.follows = "core/gritlint";
    stryker-js-effect.follows = "core/stryker-js-effect";
    tool-sandbox = {
      url = "github:systemfsoftware/tool-sandbox/d5defc77d1bf20678fb65f045ccf863dea2eab85";
      inputs.nixpkgs.follows = "nixpkgs";
    };
  };

  outputs = { self, nixpkgs, core, pnpm-release-management, dprint, gritlint, stryker-js-effect, tool-sandbox }:
    let
      lib = nixpkgs.lib;
      systems = [ "x86_64-linux" "aarch64-linux" ];
      forEachSystem = fn: lib.genAttrs systems (system: fn nixpkgs.legacyPackages.${system});

      workspaceOf = pkgs:
        pnpm-release-management.lib.mkPnpmWorkspacePackages {
          inherit pkgs;
          src = self;
          pname = "testing";
          pnpm = pkgs.pnpm_12;
        };
    in
    {
      packages = forEachSystem (pkgs:
        let
          workspace = workspaceOf pkgs;
          own = {
            inherit (gritlint.packages.${pkgs.stdenv.hostPlatform.system}) gritlint gritlint-unwrapped;
            inherit (stryker-js-effect.packages.${pkgs.stdenv.hostPlatform.system}) stryker;
            fallow = pkgs.callPackage ./nix/fallow.nix {
              wrapSandboxed = tool-sandbox.lib.wrapSandboxed pkgs;
            };
          };
          clashes = builtins.attrNames (builtins.intersectAttrs own workspace);
        in
        assert clashes == [ ] || throw "flake.nix: workspace packages ${lib.concatStringsSep ", " clashes} collide with flake packages";
        workspace // own);

      devShells = forEachSystem (pkgs: {
        default = pkgs.mkShell {
          packages = [
            dprint.packages.${pkgs.stdenv.hostPlatform.system}.default
            self.packages.${pkgs.stdenv.hostPlatform.system}.gritlint
            self.packages.${pkgs.stdenv.hostPlatform.system}.stryker
            self.packages.${pkgs.stdenv.hostPlatform.system}.fallow
            pkgs.nodejs_26
            pkgs.pnpm_12
          ];
          shellHook = ''
            ln -sfn ${self.packages.${pkgs.stdenv.hostPlatform.system}.stryker}/lib/node_modules "$(git rev-parse --show-toplevel)/.stryker"
          '';
        };
      });
    };
}
