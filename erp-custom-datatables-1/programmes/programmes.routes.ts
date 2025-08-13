import { NgModule } from "@angular/core";
import { RouterModule, Routes } from "@angular/router";

export const admin: Routes = [
  {
    path: "programmes",
    children: [
      { path: "", redirectTo: "list", pathMatch: "full" },
      {
        path: "list",
        loadComponent: () =>
          import("./programme-list/programme-list.component").then(
            (m) => m.ProgrammeListComponent
          ),
        title: "programee List",
      },
    
    ],
  },
];
@NgModule({
  imports: [RouterModule.forChild(admin)],
  exports: [RouterModule],
})
export class programmesRoutingModule {
  static routes = admin;
}
